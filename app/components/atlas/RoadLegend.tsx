export default function RoadLegend() {
  return (
    <div className="road-legend" aria-label="歴史街道の線種の凡例">
      <h2>歴史街道の線種</h2>
      <ul>
        <li>
          <span className="road-line-sample road-line-solid" aria-hidden="true" />
          <span>実線: 確認できた区間</span>
        </li>
        <li>
          <span className="road-line-sample road-line-dashed" aria-hidden="true" />
          <span>破線: 推定</span>
        </li>
        <li>
          <span className="road-line-sample road-line-dotted" aria-hidden="true" />
          <span>点線: 諸説あり</span>
        </li>
      </ul>
    </div>
  );
}
