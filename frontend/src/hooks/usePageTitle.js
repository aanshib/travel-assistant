import { useEffect } from "react";

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | Tripledger` : "Tripledger: travel guides and trip plans with honest budgets";
  }, [title]);
}
