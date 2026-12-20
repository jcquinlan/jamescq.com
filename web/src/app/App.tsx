import { BrowserRouter, Routes, Route } from 'react-router-dom'
import RequireAuth from './components/RequireAuth'
import DashboardPage from './pages/DashboardPage'
import JournalPage from './pages/JournalPage'
import JournalEditPage from './pages/JournalEditPage'
import LoginPage from './pages/LoginPage'

// The React single-page app. Astro mounts it in the browser only
// (client:only in AppShell.astro), so it is never rendered on the server.
// The header and footer around it are Astro's, the same as on the public
// pages (components/Header.astro); this app is only what is between them.
// Blog posts are written at /journal: the name is older than the blog, and
// the API and database still use it.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="journal" element={<RequireAuth><JournalPage /></RequireAuth>} />
        <Route path="journal/new" element={<RequireAuth><JournalEditPage /></RequireAuth>} />
        <Route path="journal/:id" element={<RequireAuth><JournalEditPage /></RequireAuth>} />
        {/* Unknown paths under /journal. Astro answers every other unknown URL with its 404 page. */}
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </BrowserRouter>
  )
}
