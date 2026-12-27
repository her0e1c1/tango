import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { cardReturnSchema } from "../cardReturn";
import { changeCardSortOrder } from "./changeCardSortOrder";
import { showCardAnswer } from "./showCardAnswer";

/** Reopens the Card whose editor has just saved. Call after the store reset, which would close it. */
export function useCardReturn(): void {
  const location = useLocation();
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const { data } = cardReturnSchema.safeParse(location.state);
    if (data === undefined) return;
    changeCardSortOrder(data.sortOrder);
    showCardAnswer(data.shownCardId);
  }, [location]);

  useEffect(() => {
    // Drop the request, so that a reload or a later visit to this history entry leaves the Card closed. The leaving
    // editor's navigation guard still blocks navigation during layout effects.
    if (location.state !== null) void navigate(location.pathname, { replace: true });
  }, [location, navigate]);
}
