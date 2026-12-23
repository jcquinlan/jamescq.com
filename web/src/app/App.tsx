import { BrowserRouter, Routes, Route } from 'react-router-dom'
import RequireAuth from './components/RequireAuth'
import DashboardPage from './pages/DashboardPage'
import PostsPage from './pages/PostsPage'
import PostEditPage from './pages/PostEditPage'
import LoginPage from './pages/LoginPage'
import PlanPage from './kitchen/PlanPage'
import GroceriesPage from './kitchen/GroceriesPage'
import RecipesPage from './kitchen/RecipesPage'
import RecipePage from './kitchen/RecipePage'
import RecipeEditPage from './kitchen/RecipeEditPage'

// The React single-page app. Astro mounts it in the browser only
// (client:only in AppShell.astro), so it is never rendered on the server.
// The header and footer around it are Astro's, the same as on the public
// pages (components/Header.astro); this app is only what is between them.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="posts" element={<RequireAuth><PostsPage /></RequireAuth>} />
        <Route path="posts/new" element={<RequireAuth><PostEditPage /></RequireAuth>} />
        <Route path="posts/:id" element={<RequireAuth><PostEditPage /></RequireAuth>} />
        <Route path="kitchen" element={<RequireAuth><PlanPage /></RequireAuth>} />
        <Route path="kitchen/groceries" element={<RequireAuth><GroceriesPage /></RequireAuth>} />
        <Route path="kitchen/recipes" element={<RequireAuth><RecipesPage /></RequireAuth>} />
        <Route path="kitchen/recipes/new" element={<RequireAuth><RecipeEditPage /></RequireAuth>} />
        <Route path="kitchen/recipes/:id" element={<RequireAuth><RecipePage /></RequireAuth>} />
        <Route path="kitchen/recipes/:id/edit" element={<RequireAuth><RecipeEditPage /></RequireAuth>} />
        {/* Unknown paths under /posts and /kitchen. Astro answers every other unknown URL with its 404 page. */}
        <Route path="*" element={<p>Page not found.</p>} />
      </Routes>
    </BrowserRouter>
  )
}
