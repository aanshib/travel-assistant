export default function SectionHead({ title, text, linkTo, linkLabel, light = false }) {
  return (
    <div className={`sec-head ${light ? "on-dark" : ""}`}>
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {linkTo && <a className="textlink" href={`#${linkTo}`}>{linkLabel || "See all"}</a>}
    </div>
  );
}
