import { Route, Routes } from 'react-router-dom'
import { AppLayout } from './layouts/AppLayout'
import { LandingPage } from './pages/LandingPage'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />} path="/">
        <Route element={<LandingPage />} index />
      </Route>
    </Routes>
  )
}
