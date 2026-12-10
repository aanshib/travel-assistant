import { useEffect, useState } from "react";
import Icon from "./Icons.jsx";
import Logo from "./Logo.jsx";
import Img from "./Img.jsx";
import SearchBox from "./SearchBox.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSaved } from "../context/SavedContext.jsx";
import { ACTIVITY_CATEGORIES, CONTINENTS, DESTINATIONS, STORY_CATEGORIES, storyBySlug } from "../data/index.js";

const NAV = [
  { id: "explore", label: "Explore", to: "/", match: (p) => p === "/" },
  { id: "destinations", label: "Destinations", to: "/destinations", mega: true, match: (p) => p.startsWith("/destinations") },
  { id: "things", label: "Things to Do", to: "/things-to-do", mega: true, match: (p) => p.startsWith("/things-to-do") },
  { id: "stories", label: "Travel Stories", to: "/stories", mega: true, match: (p) => p.startsWith("/stories") },
  { id: "trips", label: "Trips", to: "/itineraries", match: (p) => p.startsWith("/itineraries") },
  { id: "inspiration", label: "Inspiration", to: "/inspiration", match: (p) => p.startsWith("/inspiration") },
];

function Mega({ id, close }) {
  if (id === "destinations") {
    return (
      <div className="mega-in mega-dest">
        {CONTINENTS.map((c) => {
          const list = DESTINATIONS.filter((d) => d.continent === c);
          return (
            <div key={c}>
              <a className="mega-h" href={`#/destinations?continent=${encodeURIComponent(c)}`} onClick={close}>{c}</a>
              <ul>
                {list.slice(0, 6).map((d) => <li key={d.slug}><a href={`#/destinations/${d.slug}`} onClick={close}>{d.name}</a></li>)}
              </ul>
            </div>
          );
        })}
        <a className="mega-feature" href="#/destinations/bali" onClick={close}>
          <Img k="bali" alt="" ratio="4 / 3" w={500} />
          <strong>Bali</strong><span>Rice terraces, temples and surf</span>
        </a>
      </div>
    );
  }
  if (id === "things") {
    return (
      <div className="mega-in mega-things">
        <div>
          <a className="mega-h" href="#/things-to-do" onClick={close}>All things to do</a>
          <ul className="two-col">
            {ACTIVITY_CATEGORIES.map((c) => <li key={c.id}><a href={`#/things-to-do?cat=${c.id}`} onClick={close}>{c.label}</a></li>)}
          </ul>
        </div>
        <a className="mega-feature" href="#/things-to-do/rafting-on-the-ganga" onClick={close}>
          <Img k="rafting" alt="" ratio="4 / 3" w={500} />
          <strong>Rafting on the Ganga</strong><span>Rishikesh, from ₹600</span>
        </a>
      </div>
    );
  }
  const feat = storyBySlug["ladakh-first-timers-guide"];
  return (
    <div className="mega-in mega-things">
      <div>
        <a className="mega-h" href="#/stories" onClick={close}>All stories</a>
        <ul className="two-col">
          {STORY_CATEGORIES.map((c) => <li key={c.id}><a href={`#/stories?cat=${c.id}`} onClick={close}>{c.label}</a></li>)}
        </ul>
      </div>
      <a className="mega-feature" href={`#/stories/${feat.slug}`} onClick={close}>
        <Img k={feat.cover} alt="" ratio="4 / 3" w={500} />
        <strong>{feat.title}</strong><span>{feat.mins} min read</span>
      </a>
    </div>
  );
}

export default function Header({ path, overlay }) {
  const { user, logout } = useAuth();
  const { count } = useSaved();
  const [open, setOpen] = useState(null);       // which mega menu is open
  const [drawer, setDrawer] = useState(false);
  const [searching, setSearching] = useState(false);
  const [account, setAccount] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => { setOpen(null); setDrawer(false); setSearching(false); setAccount(false); }, [path]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const esc = (e) => { if (e.key === "Escape") { setOpen(null); setSearching(false); setDrawer(false); setAccount(false); } };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drawer]);

  const clear = overlay && !scrolled && !open && !searching && !drawer;
  const first = user ? user.name?.split(" ")[0] : "";

  return (
    <header className={`hdr ${clear ? "hdr-clear" : "hdr-solid"}`} onMouseLeave={() => setOpen(null)}>
      <div className="hdr-bar">
        <a className="brand" href="#/" aria-label="Tripledger home"><Logo /><span>Tripledger</span></a>

        <nav className="hdr-nav" aria-label="Main">
          <ul>
            {NAV.map((n) => (
              <li key={n.id} onMouseEnter={() => setOpen(n.mega ? n.id : null)}>
                <a href={`#${n.to}`} className={n.match(path) ? "active" : undefined} aria-current={n.match(path) ? "page" : undefined}
                  aria-haspopup={n.mega ? "true" : undefined} aria-expanded={n.mega ? open === n.id : undefined}
                  onFocus={() => n.mega && setOpen(n.id)}>
                  {n.label}
                  {n.mega && <Icon name="chevron" size={14} />}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hdr-tools">
          <button type="button" className="tool" aria-label="Search" aria-expanded={searching} onClick={() => { setSearching(!searching); setOpen(null); }}>
            <Icon name="search" />
          </button>
          <a className="tool saved-link" href="#/saved" aria-label={`Saved places, ${count} saved`}>
            <Icon name="heart" />{count > 0 && <b className="badge">{count}</b>}
          </a>
          {user ? (
            <div className="acct">
              <button type="button" className="tool acct-btn" aria-expanded={account} aria-haspopup="menu" onClick={() => setAccount(!account)}>
                <span className="avatar" aria-hidden="true">{first?.[0]?.toUpperCase() || "U"}</span>
                <span className="acct-name">{first}</span>
              </button>
              {account && (
                <ul className="acct-menu" role="menu">
                  <li role="none"><a role="menuitem" href="#/trips">My trips</a></li>
                  <li role="none"><a role="menuitem" href="#/saved">Saved places</a></li>
                  <li role="none"><a role="menuitem" href="#/profile">Profile</a></li>
                  <li role="none"><button role="menuitem" type="button" onClick={logout}>Log out</button></li>
                </ul>
              )}
            </div>
          ) : (
            <a className="tool login-link" href="#/login"><Icon name="user" /><span>Log in</span></a>
          )}
          <a className="btn btn-accent hdr-cta" href="#/planner">Plan a trip</a>
          <button type="button" className="tool menu-btn" aria-label="Open menu" aria-expanded={drawer} onClick={() => setDrawer(true)}><Icon name="menu" size={24} /></button>
        </div>
      </div>

      {open && <div className="mega" onMouseEnter={() => setOpen(open)}><Mega id={open} close={() => setOpen(null)} /></div>}
      {searching && <div className="hdr-search"><SearchBox variant="header" autoFocus onDone={() => setSearching(false)} /></div>}

      {drawer && (
        <div className="drawer" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="drawer-top">
            <a className="brand" href="#/"><Logo /><span>Tripledger</span></a>
            <button type="button" className="tool" aria-label="Close menu" onClick={() => setDrawer(false)}><Icon name="close" size={24} /></button>
          </div>
          <SearchBox variant="drawer" onDone={() => setDrawer(false)} />
          <ul className="drawer-nav">
            {NAV.map((n) => <li key={n.id}><a href={`#${n.to}`} className={n.match(path) ? "active" : undefined}>{n.label}</a></li>)}
            <li><a href="#/saved">Saved places{count > 0 ? ` (${count})` : ""}</a></li>
            {user ? (
              <>
                <li><a href="#/trips">My trips</a></li>
                <li><a href="#/profile">Profile</a></li>
                <li><button type="button" onClick={logout}>Log out</button></li>
              </>
            ) : (
              <>
                <li><a href="#/login">Log in</a></li>
                <li><a href="#/signup">Create an account</a></li>
              </>
            )}
          </ul>
          <a className="btn btn-accent drawer-cta" href="#/planner">Plan a trip</a>
        </div>
      )}
    </header>
  );
}
