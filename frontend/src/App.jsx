import { useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { SavedProvider } from "./context/SavedContext.jsx";
import { go, matchPath, parseRoute, useRoute } from "./route.js";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Home from "./pages/Home.jsx";
import Destinations from "./pages/Destinations.jsx";
import DestinationDetail from "./pages/DestinationDetail.jsx";
import Stories from "./pages/Stories.jsx";
import StoryDetail from "./pages/StoryDetail.jsx";
import ThingsToDo from "./pages/ThingsToDo.jsx";
import ActivityDetail from "./pages/ActivityDetail.jsx";
import Inspiration from "./pages/Inspiration.jsx";
import CollectionDetail from "./pages/CollectionDetail.jsx";
import Itineraries from "./pages/Itineraries.jsx";
import ItineraryDetail from "./pages/ItineraryDetail.jsx";
import NewTrip from "./pages/NewTrip.jsx";
import PlanView from "./pages/PlanView.jsx";
import Trips from "./pages/Trips.jsx";
import Saved from "./pages/Saved.jsx";
import Search from "./pages/Search.jsx";
import About from "./pages/About.jsx";
import Tips from "./pages/Tips.jsx";
import Contact from "./pages/Contact.jsx";
import Profile from "./pages/Profile.jsx";
import Auth from "./pages/Auth.jsx";
import NotFound from "./pages/NotFound.jsx";

// Pages that open with a full-bleed photo: the header sits transparent on top of it.
const OVERLAY = ["/", "/destinations/:s", "/stories/:s", "/things-to-do/:s", "/inspiration/:s", "/itineraries/:s", "/about"];

function Shell() {
  const route = useRoute();
  const { user, checking, setUser } = useAuth();
  const { path, query } = parseRoute(route);

  // Always start a new page at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [route]);

  if (checking) return <p className="boot">Loading…</p>;

  const m = (pattern) => matchPath(pattern, path);
  const gated = (el, why) => <RequireAuth route={route} why={why}>{el}</RequireAuth>;
  const after = query.next && query.next.startsWith("/") ? query.next : "/";
  const authDone = (u) => setUser(u); // <AlreadyIn> then sends the user on to `after`

  let page; let bare = false; let p;
  if (path === "/") page = <Home />;
  else if (path === "/destinations") page = <Destinations query={query} />;
  else if ((p = m("/destinations/:slug"))) page = <DestinationDetail slug={p.slug} />;
  else if (path === "/stories") page = <Stories query={query} />;
  else if ((p = m("/stories/:slug"))) page = <StoryDetail slug={p.slug} />;
  else if (path === "/things-to-do") page = <ThingsToDo query={query} />;
  else if ((p = m("/things-to-do/:slug"))) page = <ActivityDetail slug={p.slug} />;
  else if (path === "/inspiration") page = <Inspiration />;
  else if ((p = m("/inspiration/:slug"))) page = <CollectionDetail slug={p.slug} />;
  else if (path === "/itineraries") page = <Itineraries query={query} />;
  else if ((p = m("/itineraries/:slug"))) page = <ItineraryDetail slug={p.slug} />;
  else if (path === "/planner") page = gated(<NewTrip query={query} />, "The trip planner saves each plan to your account.");
  else if ((p = m("/plan/:id"))) page = gated(<PlanView id={p.id} />, "Trip plans belong to your account.");
  else if (path === "/trips") page = gated(<Trips />, "Your trips are stored on your account.");
  else if (path === "/profile") page = gated(<Profile />, "Your profile is part of your account.");
  else if (path === "/saved") page = <Saved />;
  else if (path === "/search") page = <Search query={query} />;
  else if (path === "/about") page = <About />;
  else if (path === "/tips") page = <Tips />;
  else if (path === "/contact") page = <Contact />;
  else if (path === "/login" || path === "/signup") {
    bare = true;
    page = user ? <AlreadyIn to={after} /> : <Auth mode={path === "/signup" ? "signup" : "login"} next={query.next} onAuthed={authDone} />;
  } else page = <NotFound />;

  const overlay = OVERLAY.some((o) => matchPath(o.replace(":s", ":x"), path));
  if (bare && !user) return <main id="main">{page}</main>;

  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>Skip to content</a>
      <Header path={path} overlay={overlay} />
      <main id="main" tabIndex={-1} className={overlay ? "" : "pad-top"} key={route}>{page}</main>
      <Footer />
    </>
  );
}

function AlreadyIn({ to }) {
  useEffect(() => { go(to); }, [to]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <SavedProvider>
        <Shell />
      </SavedProvider>
    </AuthProvider>
  );
}
