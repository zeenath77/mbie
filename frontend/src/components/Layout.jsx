import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore, useUIStore } from '../utils/store';

const navItems = [
  { to: '/dashboard',  label: 'DASHBOARD',   icon: '⬡' },
  { to: '/candidates', label: 'CANDIDATES',  icon: '◎' },
];

export default function Layout() {
  const { user, logout }    = useAuthStore();
  const { sidebarOpen, toggleSidebar, notifications, removeNotification } = useUIStore();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display:'flex', height:'100vh', background:'#050810', color:'#e2e8f0', fontFamily:'DM Sans, sans-serif', overflow:'hidden' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarOpen ? 200 : 56,
        transition: 'width 0.3s cubic-bezier(0.4,0,0.2,1)',
        borderRight: '1px solid rgba(99,179,237,0.1)',
        display:'flex', flexDirection:'column',
        background:'rgba(12,17,32,0.9)',
        overflow:'hidden', flexShrink:0,
      }}>
        {/* Logo */}
        <div style={{ padding:'14px 14px 10px', borderBottom:'1px solid rgba(99,179,237,0.08)', display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:28, height:28, background:'linear-gradient(135deg,#63b3ed,#4fd1c5)', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontSize:12, fontWeight:700, color:'#050810' }}>M</div>
          {sidebarOpen && <span style={{ fontFamily:'Bebas Neue, sans-serif', fontSize:16, letterSpacing:3, color:'#63b3ed', whiteSpace:'nowrap' }}>MBIE</span>}
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'12px 8px', display:'flex', flexDirection:'column', gap:4 }}>
          {navItems.map(item => (
            <NavLink key={item.to} to={item.to} style={({ isActive }) => ({
              display:'flex', alignItems:'center', gap:10,
              padding:'8px 10px', borderRadius:6,
              textDecoration:'none', fontSize:10,
              fontFamily:'DM Mono, monospace', letterSpacing:1.5,
              color: isActive ? '#63b3ed' : '#718096',
              background: isActive ? 'rgba(99,179,237,0.08)' : 'transparent',
              border: isActive ? '1px solid rgba(99,179,237,0.15)' : '1px solid transparent',
              transition:'all 0.15s',
            })}>
              <span style={{ fontSize:14, flexShrink:0 }}>{item.icon}</span>
              {sidebarOpen && <span style={{ whiteSpace:'nowrap' }}>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding:'10px 10px', borderTop:'1px solid rgba(99,179,237,0.08)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:28, height:28, borderRadius:'50%', background:'linear-gradient(135deg,#63b3ed,#4fd1c5)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700, color:'#050810', flexShrink:0 }}>
              {user?.name?.[0] || 'U'}
            </div>
            {sidebarOpen && (
              <div style={{ flex:1, overflow:'hidden' }}>
                <div style={{ fontSize:11, fontWeight:600, color:'#e2e8f0', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{user?.name}</div>
                <div style={{ fontSize:9, color:'#718096', fontFamily:'DM Mono, monospace', letterSpacing:0.5 }}>{user?.role?.toUpperCase()}</div>
              </div>
            )}
          </div>
          {sidebarOpen && (
            <button onClick={handleLogout} style={{ marginTop:8, width:'100%', padding:'5px', borderRadius:4, border:'1px solid rgba(252,129,129,0.2)', background:'rgba(252,129,129,0.06)', color:'#fc8181', fontSize:9, fontFamily:'DM Mono, monospace', letterSpacing:1, cursor:'pointer' }}>
              LOGOUT
            </button>
          )}
        </div>
      </aside>

      {/* Toggle sidebar */}
      <button onClick={toggleSidebar} style={{
        position:'fixed', left: sidebarOpen ? 188 : 44, top:'50%', transform:'translateY(-50%)',
        zIndex:50, width:16, height:40, borderRadius:4,
        background:'rgba(99,179,237,0.1)', border:'1px solid rgba(99,179,237,0.2)',
        color:'#63b3ed', cursor:'pointer', fontSize:10, transition:'left 0.3s',
      }}>
        {sidebarOpen ? '‹' : '›'}
      </button>

      {/* Main content */}
      <main style={{ flex:1, overflow:'auto', position:'relative' }}>
        <Outlet />
      </main>

      {/* Notifications */}
      <div style={{ position:'fixed', bottom:16, right:16, display:'flex', flexDirection:'column', gap:8, zIndex:100 }}>
        {notifications.map(n => (
          <div key={n.id} style={{
            background:'#111827', border:'1px solid rgba(99,179,237,0.25)',
            borderRadius:8, padding:'10px 14px', fontSize:12, color:'#e2e8f0',
            display:'flex', gap:8, alignItems:'center', boxShadow:'0 8px 24px rgba(0,0,0,0.5)',
            animation:'slideIn 0.3s ease',
          }}>
            <span>{n.type === 'error' ? '⚠' : '✓'}</span>
            <span>{n.msg}</span>
            <button onClick={() => removeNotification(n.id)} style={{ marginLeft:4, background:'none', border:'none', color:'#718096', cursor:'pointer', fontSize:14 }}>×</button>
          </div>
        ))}
      </div>
    </div>
  );
}
