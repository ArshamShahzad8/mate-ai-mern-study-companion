export default function Loader({ label = 'Loading...' }) {
  return (
    <div className="loader-wrap">
      <span className="loader-orbit"><span className="loader" /></span>
      <span>{label}</span>
    </div>
  );
}
