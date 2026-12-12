import { useState } from 'react';
import AdminHeader from '../components/Admin/AdminHeader';
import UsersTab from '../components/Admin/UsersTab';
import AiConfigTab from '../components/Admin/AiConfigTab';
import KnowledgeTab from '../components/Admin/KnowledgeTab';
import CasesTab from '../components/Admin/CasesTab';
import HeroImageTab from '../components/Admin/HeroImageTab';
import StatsTab from '../components/Admin/StatsTab';
import { theme } from '../styles/theme';

const TABS = [
  { key: 'stats', label: 'Statistik', component: StatsTab, wide: true },
  { key: 'cases', label: 'Kasus', component: CasesTab },
  { key: 'users', label: 'Pengguna', component: UsersTab },
  { key: 'ai', label: 'Konfigurasi AI', component: AiConfigTab },
  { key: 'knowledge', label: 'Basis Pengetahuan', component: KnowledgeTab },
  { key: 'hero', label: 'Gambar Beranda', component: HeroImageTab },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('stats');
  const active = TABS.find((t) => t.key === activeTab);
  const ActiveComponent = active?.component;

  return (
    <div style={{ minHeight: '100vh', background: theme.background }}>
      <AdminHeader />
      <div className="admin-main" style={{ maxWidth: active?.wide ? 1240 : 960, margin: '0 auto' }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                background: activeTab === tab.key ? theme.primary : '#ffffff',
                color: activeTab === tab.key ? '#ffffff' : theme.text,
                border: `1px solid ${activeTab === tab.key ? theme.primary : theme.border}`,
                borderRadius: 20,
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {active?.wide ? (
          ActiveComponent && <ActiveComponent />
        ) : (
          <div style={{ background: '#ffffff', borderRadius: 14, padding: 24 }}>
            {ActiveComponent && <ActiveComponent />}
          </div>
        )}
      </div>
    </div>
  );
}
