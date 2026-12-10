import Logo from "./Logo.jsx";
import { ACTIVITY_CATEGORIES, STORY_CATEGORIES } from "../data/index.js";

export default function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap ftr-grid">
        <div className="ftr-brand">
          <a className="brand" href="#/"><Logo size={30} /><span>Tripledger</span></a>
          <p>Travel guides and trip plans with honest budgets. Every price says whether it was sourced or estimated.</p>
          <a className="btn btn-accent" href="#/planner">Plan a trip</a>
        </div>
        <nav aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li><a href="#/destinations">Destinations</a></li>
            <li><a href="#/things-to-do">Things to do</a></li>
            <li><a href="#/stories">Travel stories</a></li>
            <li><a href="#/itineraries">Trips and itineraries</a></li>
            <li><a href="#/inspiration">Inspiration</a></li>
            <li><a href="#/tips">Travel tips</a></li>
          </ul>
        </nav>
        <nav aria-label="Things to do">
          <h2>Things to do</h2>
          <ul>{ACTIVITY_CATEGORIES.slice(0, 6).map((c) => <li key={c.id}><a href={`#/things-to-do?cat=${c.id}`}>{c.label}</a></li>)}</ul>
        </nav>
        <nav aria-label="Stories">
          <h2>Stories</h2>
          <ul>{STORY_CATEGORIES.slice(0, 6).map((c) => <li key={c.id}><a href={`#/stories?cat=${c.id}`}>{c.label}</a></li>)}</ul>
        </nav>
        <nav aria-label="Company">
          <h2>Tripledger</h2>
          <ul>
            <li><a href="#/about">About us</a></li>
            <li><a href="#/contact">Contact us</a></li>
            <li><a href="#/planner">AI trip planner</a></li>
            <li><a href="#/trips">My trips</a></li>
            <li><a href="#/saved">Saved places</a></li>
            <li><a href="#/profile">Profile</a></li>
          </ul>
        </nav>
      </div>
      <div className="wrap ftr-base">
        <p>© {new Date().getFullYear()} Tripledger. Guide content is sample editorial copy. Photography via Unsplash.</p>
        <p>Budgets are guides, not quotes. Check prices, visas and entry rules before you book.</p>
      </div>
    </footer>
  );
}
