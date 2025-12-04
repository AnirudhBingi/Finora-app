import { useEffect, useMemo } from "react";
import { useRoute } from "@react-navigation/native";
import { ContextAction, useNavigationChromeStore } from "../state/useNavigationChromeStore";

/**
 * Register contextual top-bar actions so the immersive chrome can surface them
 * (e.g. in the bottom dock when collapsed). Call inside screen components.
 */
export function useTopBarContextActions(actions: ContextAction[] | undefined | null) {
  const route = useRoute();
  const registerContextActions = useNavigationChromeStore((state) => state.registerContextActions);

  const memoized = useMemo(
    () => (actions ? actions.filter(Boolean) : []),
    [actions]
  );

  useEffect(() => {
    registerContextActions(route.name, memoized);
    return () => {
      registerContextActions(route.name, []);
    };
  }, [memoized, registerContextActions, route.name]);
}

