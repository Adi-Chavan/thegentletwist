import * as React from "react"

/**
 * A minimal history-based router — zero dependencies, SPA-fallback friendly
 * under `vite dev` and `vite preview`.
 */

interface RouteState {
  path: string
  query: URLSearchParams
  key: number
}

const RouterContext = React.createContext<RouteState | null>(null)

export function parseLocation(): RouteState {
  const search = window.location.search
  return {
    path: window.location.pathname.replace(/\/+$/, "") || "/",
    query: new URLSearchParams(search),
    key: Date.now(),
  }
}

export function navigate(
  to: string,
  opts: { replace?: boolean; keepScroll?: boolean } = {}
) {
  const url = to.startsWith("http") ? to : `${to}`
  if (opts.replace) {
    window.history.replaceState({}, "", url)
  } else {
    window.history.pushState({}, "", url)
  }
  window.dispatchEvent(new PopStateEvent("popstate"))
  if (!opts.keepScroll) {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
  }
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<RouteState>(parseLocation)

  React.useEffect(() => {
    const onPop = () => {
      setState(parseLocation())
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  return <RouterContext.Provider value={state}>{children}</RouterContext.Provider>
}

export function useRoute(): RouteState {
  const ctx = React.useContext(RouterContext)
  if (!ctx) throw new Error("useRoute must be used within <RouterProvider>")
  return ctx
}

export function Link({
  to,
  replace,
  keepScroll,
  onClick,
  children,
  ...rest
}: React.ComponentProps<"a"> & { to: string; replace?: boolean; keepScroll?: boolean }) {
  const isExternal = to.startsWith("http") || to.startsWith("mailto:")
  return (
    <a
      href={to}
      onClick={(e) => {
        onClick?.(e)
        if (isExternal || e.defaultPrevented || e.metaKey || e.ctrlKey) return
        e.preventDefault()
        navigate(to, { replace, keepScroll })
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
