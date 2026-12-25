import { z } from "zod";

import { isValidDayString } from "../seed/dates";

const viewshedSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug は英小文字・数字・ハイフンだけを使い、ハイフンで区切ってください");

const nonEmptyString = z.string().refine((value) => value.trim().length > 0, "空文字にできません");

const longitudeSchema = z
  .number()
  .finite()
  .min(-180, "経度は -180 以上にしてください")
  .max(180, "経度は 180 以下にしてください");

const latitudeSchema = z
  .number()
  .finite()
  .min(-90, "緯度は -90 以上にしてください")
  .max(90, "緯度は 90 以下にしてください");

const coordinateSchema = z.tuple([longitudeSchema, latitudeSchema]);
const positiveMetersSchema = z.number().finite().positive("高さ・寸法は 0 より大きい数にしてください");

export const viewshedDataSchema = z
  .object({
    slug: viewshedSlugSchema,
    title: nonEmptyString,
    observer: coordinateSchema,
    observer_ground_m: z.number().finite(),
    eye_height_m: positiveMetersSchema,
    target_height_m: positiveMetersSchema,
    dataset_id: nonEmptyString,
    zoom: z.number().int("zoom は整数にしてください").min(0, "zoom は 0 以上にしてください"),
    pixel_size_m: positiveMetersSchema,
    coordinates: z.tuple([coordinateSchema, coordinateSchema, coordinateSchema, coordinateSchema]),
    note: z.string(),
    generated_at: z.string().refine(isValidDayString, "generated_at は存在する YYYY-MM-DD 形式の日付にしてください"),
  })
  .strict();

export type ViewshedData = z.output<typeof viewshedDataSchema>;
