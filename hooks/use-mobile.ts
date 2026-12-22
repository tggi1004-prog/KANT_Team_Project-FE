import * as React from "react"

const MOBILE_BREAKPOINT = 768
const QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

// shadcn 원본은 effect 안에서 setState를 불러 lint(react-hooks/set-state-in-effect)에 걸려서
// 브라우저 미디어 쿼리를 useSyncExternalStore로 구독하도록 바꿈. 서버 렌더링에서는 데스크톱(false)으로 본다.
function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener("change", onChange)
  return () => mql.removeEventListener("change", onChange)
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  )
}
