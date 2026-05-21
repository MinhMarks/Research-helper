
import { useState } from 'react';
import { useProjects } from './features/useProjects';
import { useResearchStats } from './features/useResearchStats';
import { useDailyBriefing } from './hooks/useDailyBriefing';
import { ProjectList } from './components/ProjectList';
import { ProjectDetail } from './components/ProjectDetail';
import { CreateProjectModal } from './components/CreateProjectModal';
import { SideNav } from './components/SideNav';
import { CheatSheetModal } from './components/CheatSheetModal';
import { GeneralLogModal } from './components/GeneralLogModal';
import { ChatWidget } from './components/ChatWidget';

import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider, useToast } from './components/ToastContext';
import { useHotkeys } from './hooks/useHotkeys';
import React, { useRef } from 'react';
import { Routes, Route, useNavigate, useParams, Navigate, useLocation } from 'react-router-dom';
import './index.css';

import { ThemeProvider, useTheme } from './components/ThemeContext';

// Helper component for routing to a specific project
function ProjectDetailWrapper({ projects, getProjectLogs, updateProjectMeta, manageList, addLog, updateLog, deleteLog, updateProjectSchema, addResource, deleteResource }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const project = projects.find(p => p.id === id);

  if (!project) return <Navigate to="/" replace />;

  return (
    <ProjectDetail
      project={project}
      logs={getProjectLogs(id)}
      onBack={() => navigate('/')}
      onUpdateProjectMeta={updateProjectMeta}
      onManageList={manageList}
      onAddLog={addLog}
      onUpdateLog={updateLog}
      onDeleteLog={deleteLog}
      onUpdateProjectSchema={updateProjectSchema}
      onAddResource={addResource}
      onDeleteResource={deleteResource}
    />
  );
}

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ErrorBoundary onReset={() => window.location.reload()}>
          <AppContent />
        </ErrorBoundary>
      </ToastProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const {
    progressItems,
    stats,
    addProgressItem,
    updateProgressValue,
    addProgressNote,
    deleteProgressItem,
    logActivity,
    loading: loadingStats
  } = useResearchStats();

  const {
    projects,
    logs,
    addProject,
    addLog,
    addResource,
    deleteResource,
    getProjectLogs,
    updateProjectSchema,
    updateLog,
    deleteLog,
    addTemplate,
    deleteTemplate,
    manageList,
    restoreLog,
    restoreProjectItem,
    emptyRecycleBin,
    globalCheatsheet,
    manageGlobalCheatsheet,
    globalNotes,
    manageGlobalNotes,
    achievements,
    manageAchievements,
    isLoading,
    updateProjectMeta
  } = useProjects();

  const { info, success, error } = useToast();
  const { theme, toggleTheme } = useTheme();
  const searchInputRef = useRef(null);

  // Power User Hotkeys
  useHotkeys('ctrl+k', () => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
      info('Search focused');
    }
  });

  const navigate = useNavigate();
  const location = useLocation();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showGlobalCheatSheet, setShowGlobalCheatSheet] = useState(false);
  const [showGeneralLog, setShowGeneralLog] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useDailyBriefing(projects);

  const filteredProjects = projects
    .filter(p =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => (b.lastActivity || 0) - (a.lastActivity || 0));

  const handleShutdown = async () => {
    if (confirm('Close Research Helper and stop background process?')) {
      try {
        await fetch('/api/shutdown', { method: 'POST' });
        document.body.innerHTML = `
        <div style="display:flex;height:100vh;justify-content:center;align-items:center;flex-direction:column;background:hsl(220 20% 10%);color:hsl(220 20% 95%);font-family:sans-serif">
            <h1 style="color:inherit">See you later!</h1>
            <p style="color:hsl(220 15% 70%)">Application has been shut down. You can close this tab.</p>
        </div>
        `;
      } catch (e) {
        // alert('Failed to shutdown server. Is it running via "node server.js"?');
        error('Failed to shutdown server. Is it running via "node server.js"?');
        console.error(e);
      }
    }
  };

  if (isLoading || loadingStats) {
    return (
      <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: 'hsl(var(--color-bg-main))' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '3rem', height: '3rem', border: '4px solid hsl(var(--color-border))',
            borderTopColor: 'hsl(var(--color-accent))', borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ marginTop: '1rem', color: 'hsl(var(--color-text-secondary))' }}>Loading database...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } } `}</style>
      </div>
    );
  }

  // --- Main Content Switcher ---
  const mainContent = (
    <Routes>
      <Route path="/progress" element={
        <ProgressView
          progressItems={progressItems}
          stats={stats}
          onAdd={addProgressItem}
          onUpdate={updateProgressValue}
          onAddNote={addProgressNote}
          onDelete={deleteProgressItem}
          projects={projects}
          onLogToProject={addLog}
        />
      } />
      <Route path="/settings" element={<SettingsView />} />
      <Route path="/project/:id" element={
        <ProjectDetailWrapper
          projects={projects}
          getProjectLogs={getProjectLogs}
          updateProjectMeta={updateProjectMeta}
          manageList={manageList}
          addLog={addLog}
          updateLog={updateLog}
          deleteLog={deleteLog}
          updateProjectSchema={updateProjectSchema}
          addResource={addResource}
          deleteResource={deleteResource}
        />
      } />
      <Route path="/" element={
        <ProjectList
          projects={filteredProjects}
          logs={logs}
          stats={stats}
          achievements={achievements}
          onManageAchievements={manageAchievements}
          onManageList={manageList}
          onSelectProject={(id) => navigate(`/project/${id}`)}
          onAddProject={addProject}
        />
      } />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <SideNav
        currentPath={location.pathname}
        onHome={() => navigate('/')}
        onCheatSheet={() => setShowGlobalCheatSheet(true)}
        onGeneralLog={() => setShowGeneralLog(true)}
        onProgress={() => navigate('/progress')}
        onSettings={() => navigate('/settings')}
        onToggleTheme={toggleTheme}
        isDarkMode={theme === 'dark'}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>
        {!location.pathname.startsWith('/project') && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '1rem 2rem', background: 'hsl(var(--color-bg-card))', borderBottom: '1px solid hsl(var(--color-border))'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Research Helper</h1>
            </div>

            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <button
                onClick={handleShutdown}
                className="btn"
                style={{ color: 'hsl(0 60% 50%)', borderColor: 'hsl(0 60% 90%)', background: 'hsl(0 60% 98%)' }}
                title="Stop background process"
              >
                ⏻
              </button>
              <div style={{ position: 'relative' }}>
                <input
                  ref={searchInputRef}
                  className="input"
                  placeholder="Search projects... (Ctrl+K)"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ maxWidth: '250px', paddingRight: '60px' }}
                />
                <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.7rem', color: 'hsl(var(--color-text-secondary))', border: '1px solid hsl(var(--color-border))', borderRadius: '4px', padding: '2px 4px' }}>
                  Ctrl+K
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- Main Area --- */}
        <main className="container" style={{ padding: '2rem', flex: 1, maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
          {mainContent}
        </main>
      </div>

      {isCreateModalOpen && (
        <CreateProjectModal
          onClose={() => setIsCreateModalOpen(false)}
          onCreate={addProject}
        />
      )}

      {showGlobalCheatSheet && (
        <CheatSheetModal
          project={{ cheatsheet: globalCheatsheet }}
          onManageList={(id, list, action, data) => manageGlobalCheatsheet(action, data)}
          onClose={() => setShowGlobalCheatSheet(false)}
        />
      )}

      {showGeneralLog && (
        <GeneralLogModal
          notes={globalNotes}
          onManageNotes={manageGlobalNotes}
          onClose={() => setShowGeneralLog(false)}
        />
      )}

      <ChatWidget />
    </div>
  );
}

export default App;
