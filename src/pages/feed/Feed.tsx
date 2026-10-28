import { Navigate, useLocation } from "react-router-dom"

/**
 * Feed route alias.
 * Na arquitetura unificada P1, o feed social tornou-se a porta de entrada da /home.
 * Este componente preserva compatibilidade retroativa com deep-links (ex: /feed?post=123)
 * e redirecionamentos legados, encaminhando transparente para /home preservando search params e hash.
 */
export default function Feed() {
  const location = useLocation()
  const target = {
    pathname: "/home",
    search: location.search || "",
    hash: location.hash || "",
  }
  return <Navigate to={target} replace />
}
