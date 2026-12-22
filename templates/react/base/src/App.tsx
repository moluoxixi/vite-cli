import { NavLink, Outlet } from 'react-router-dom'

export default function App(): JSX.Element {
  return (
    <>
      <nav aria-label="主导航" className="template-nav">
        <NavLink to="/" end>首页</NavLink>
        <NavLink to="/about">关于</NavLink>
        <NavLink to="/guide" end>指南</NavLink>
        <NavLink to="/guide/advanced" end>进阶</NavLink>
        <NavLink to="/guide/advanced/topic">三级标题</NavLink>
      </nav>
      <main className="template-content">
        <Outlet />
      </main>
    </>
  )
}
