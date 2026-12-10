from pathlib import Path
import json
import os
import time
import urllib.request
import zipfile

import geopandas as gpd
import pandas as pd
from shapely.geometry import LineString, box, mapping
from shapely.ops import linemerge

ROOT = Path(__file__).resolve().parents[1]
DATA_SRC = ROOT / "data-src"
OUTPUT_DIR = ROOT / "public" / "data"
BBOX_VALUES = (138.9, 34.8, 140.9, 36.6)
MAX_GEOJSON_BYTES = 2 * 1024 * 1024

COAST_URL = "https://codh.rois.ac.jp/historical-gis/edo-coast/coast-polygon.zip"
ROADS_URL = "https://codh.rois.ac.jp/historical-gis/edo-road/geopackage.zip"
COAST_ZIP = DATA_SRC / "coast-polygon.zip"
ROADS_ZIP = DATA_SRC / "geopackage.zip"
COAST_SHP = DATA_SRC / "coast-polygon" / "coast-polygon.shp"
ROADS_GPKG = DATA_SRC / "geopackage" / "edo-road-v4.gpkg"
ROADS_LAYER = "road_codh_260731"
ROAD_COLUMNS = ["numbering", "name", "alt_name", "start", "end"]


def download_zip(url: str, destination: Path) -> None:
    if destination.exists() and zipfile.is_zipfile(destination):
        print(f"download skipped: {destination.name} ({destination.stat().st_size} bytes)")
        return

    part = destination.with_suffix(destination.suffix + ".part")
    last_error = None
    for attempt in range(1, 5):
        try:
            print(f"downloading: {url}")
            with urllib.request.urlopen(url, timeout=120) as response, part.open("wb") as out:
                while True:
                    chunk = response.read(256 * 1024)
                    if not chunk:
                        break
                    out.write(chunk)
            if not zipfile.is_zipfile(part):
                raise RuntimeError(f"downloaded file is not a valid zip: {destination.name}")
            part.replace(destination)
            print(f"downloaded: {destination.name} ({destination.stat().st_size} bytes)")
            return
        except Exception as error:
            last_error = error
            print(f"download attempt {attempt} failed: {error}")
            if part.exists():
                part.unlink()
            time.sleep(attempt * 2)
    raise RuntimeError(f"failed to download {url}: {last_error}")


def extract_zip_safely(zip_path: Path, destination: Path) -> None:
    destination_resolved = destination.resolve()
    with zipfile.ZipFile(zip_path) as archive:
        for member in archive.infolist():
            target = (destination / member.filename).resolve()
            if os.path.commonpath([destination_resolved, target]) != str(destination_resolved):
                raise RuntimeError(f"unsafe path in zip: {member.filename}")
        archive.extractall(destination)


def ensure_inputs() -> None:
    DATA_SRC.mkdir(parents=True, exist_ok=True)
    download_zip(COAST_URL, COAST_ZIP)
    download_zip(ROADS_URL, ROADS_ZIP)
    extract_zip_safely(COAST_ZIP, DATA_SRC)
    extract_zip_safely(ROADS_ZIP, DATA_SRC)
    for path in [COAST_SHP, ROADS_GPKG]:
        if not path.exists():
            raise FileNotFoundError(path)


def read_wgs84(path: Path, layer: str | None = None) -> gpd.GeoDataFrame:
    if layer is None:
        frame = gpd.read_file(path, engine="pyogrio")
    else:
        frame = gpd.read_file(path, layer=layer, engine="pyogrio")
    if frame.crs is None:
        raise RuntimeError(f"CRS is missing: {path}")
    if frame.crs.to_epsg() != 4326:
        frame = frame.to_crs(4326)
    return frame


def iter_lines(geometry):
    if geometry.is_empty:
        return
    if geometry.geom_type == "LineString":
        yield geometry
        return
    if hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from iter_lines(part)


def split_segments(line: LineString):
    coords = list(line.coords)
    for index in range(len(coords) - 1):
        if coords[index] != coords[index + 1]:
            yield LineString([coords[index], coords[index + 1]])


def bbox_edge_kind(segment: LineString, minx: float, miny: float, maxx: float, maxy: float) -> str | None:
    epsilon = 1e-9
    (x1, y1), (x2, y2) = segment.coords
    if abs(x1 - minx) < epsilon and abs(x2 - minx) < epsilon:
        return "left"
    if abs(x1 - maxx) < epsilon and abs(x2 - maxx) < epsilon:
        return "right"
    if abs(y1 - miny) < epsilon and abs(y2 - miny) < epsilon:
        return "bottom"
    if abs(y1 - maxy) < epsilon and abs(y2 - maxy) < epsilon:
        return "top"
    return None


def coastline_lines(clipped: gpd.GeoDataFrame):
    minx, miny, maxx, maxy = BBOX_VALUES
    segments = []
    removed_counts = {}
    for geometry in clipped.geometry.boundary:
        for line in iter_lines(geometry):
            for segment in split_segments(line):
                kind = bbox_edge_kind(segment, minx, miny, maxx, maxy)
                if kind is None:
                    segments.append(segment)
                else:
                    removed_counts[kind] = removed_counts.get(kind, 0) + 1
    if not segments:
        raise RuntimeError("no coastline segments remained in the clipping bounds")
    merged = linemerge(segments)
    return merged, removed_counts


def round_coordinates(value):
    if isinstance(value, (list, tuple)):
        if value and all(isinstance(item, (int, float)) for item in value):
            return [round(float(item), 5) for item in value]
        return [round_coordinates(item) for item in value]
    return value


def rounded_geometry(geometry) -> dict:
    result = mapping(geometry)
    result["coordinates"] = round_coordinates(result["coordinates"])
    return result


def compact_json(data: dict) -> str:
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"


def write_limited(path: Path, build, initial_tolerance: float, label: str) -> tuple[int, float]:
    tolerance = initial_tolerance
    for _ in range(12):
        text = compact_json(build(tolerance))
        size = len(text.encode("utf-8"))
        if size <= MAX_GEOJSON_BYTES:
            path.write_text(text, encoding="utf-8")
            return size, tolerance
        tolerance = 0.0001 if tolerance == 0 else tolerance * 2
    raise RuntimeError(f"{label} exceeds {MAX_GEOJSON_BYTES} bytes even after simplification")


def prepare_coastline(bbox) -> tuple[int, float, dict]:
    coast = read_wgs84(COAST_SHP)
    clipped = gpd.clip(coast, bbox)
    if clipped.empty:
        raise RuntimeError("no coastline polygons intersect the clipping bounds")
    merged, removed_counts = coastline_lines(clipped)

    def build(tolerance: float) -> dict:
        simplified = merged.simplify(tolerance, preserve_topology=True)
        return {
            "type": "FeatureCollection",
            "features": [
                {
                    "type": "Feature",
                    "properties": {},
                    "geometry": rounded_geometry(simplified),
                }
            ],
        }

    size, tolerance = write_limited(OUTPUT_DIR / "edo-coast.geojson", build, 0.0005, "edo-coast.geojson")
    return size, tolerance, removed_counts


def prepare_roads(bbox) -> tuple[int, float, list[str]]:
    roads = read_wgs84(ROADS_GPKG, ROADS_LAYER)
    clipped = gpd.clip(roads, bbox)
    clipped = clipped[~clipped.geometry.is_empty].copy()
    if clipped.empty:
        raise RuntimeError("no roads intersect the clipping bounds")
    missing_columns = [column for column in ROAD_COLUMNS if column not in clipped.columns]
    if missing_columns:
        raise RuntimeError(f"missing road columns: {missing_columns}")

    def build(tolerance: float) -> dict:
        geometries = clipped.geometry if tolerance == 0 else clipped.geometry.simplify(tolerance, preserve_topology=True)
        features = []
        for index, geometry in geometries.items():
            row = clipped.loc[index]
            properties = {}
            for column in ROAD_COLUMNS:
                value = row[column]
                properties[column] = None if pd.isna(value) else str(value)
            features.append(
                {
                    "type": "Feature",
                    "properties": properties,
                    "geometry": rounded_geometry(geometry),
                }
            )
        return {"type": "FeatureCollection", "features": features}

    size, tolerance = write_limited(OUTPUT_DIR / "edo-roads.geojson", build, 0, "edo-roads.geojson")
    names = [str(value) for value in clipped["name"].tolist()]
    return size, tolerance, names


def main() -> None:
    ensure_inputs()
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    bbox = box(*BBOX_VALUES)
    coast_size, coast_tolerance, removed_counts = prepare_coastline(bbox)
    roads_size, roads_tolerance, road_names = prepare_roads(bbox)

    print(f"edo-coast.geojson: {coast_size} bytes, simplify_tolerance={coast_tolerance}")
    print(f"removed clipping-frame segments: {removed_counts}")
    print(f"edo-roads.geojson: {roads_size} bytes, simplify_tolerance={roads_tolerance}")
    print(f"roads in bounds ({len(road_names)}): {', '.join(road_names)}")


if __name__ == "__main__":
    main()
