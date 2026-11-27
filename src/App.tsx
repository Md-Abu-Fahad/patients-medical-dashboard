import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, SlidersHorizontal } from 'lucide-react';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { AuthView } from './components/AuthView';
import { FilterSidebar } from './components/FilterSidebar';
import { HealthRiskOverview } from './components/HealthRiskOverview';
import { KpiGrid } from './components/KpiGrid';
import { ManagePatientsView } from './components/ManagePatientsView';
import { PatientRecordsTable } from './components/PatientRecordsTable';
import { exportPatientsToCsv } from './data/patientsData';
import type { ActiveTab, AuthUser, FilterState, PatientRecord } from './types/patient';

const AGE_GROUPS = ['0-18', '19-30', '31-45', '46-60', '61+'];
const BLOOD_GROUPS = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
const SMOKING_STATUSES = ['Never', 'Former', 'Current'];

type DashboardTab = Exclude<ActiveTab, 'login'>;

function getDashboardTabFromPath(pathname: string): DashboardTab {
  const clean = pathname.replace(/\/+$/, '').toLowerCase();
  if (clean === '/risks') return 'risks';
  if (clean === '/records') return 'records';
  if (clean === '/manage') return 'manage';
  return 'overview';
}

export default function App() {
  const [patients, setPatients] = useState<PatientRecord[]>([]);

  const filterOptions = useMemo(() => {
    const dates = patients.map((p) => p.admission_date).sort();
    return {
      genders: ['Male', 'Female', 'Other'],
      ageGroups: AGE_GROUPS,
      bloodGroups: BLOOD_GROUPS,
      conditions: Array.from(new Set(patients.map((p) => p.medical_condition))).sort(),
      smokingStatuses: SMOKING_STATUSES,
      cities: Array.from(new Set(patients.map((p) => p.city))).sort(),
      minDate: dates[0] ?? '2025-01-01',
      maxDate: dates[dates.length - 1] ?? '2025-12-31',
    };
  }, [patients]);

  const initialFilters: FilterState = useMemo(
    () => ({
      gender: 'All',
      ageGroup: 'All',
      bloodGroup: 'All',
      medicalCondition: 'All',
      diabetes: 'All',
      smokingStatus: 'All',
      city: 'All',
      startDate: '',
      endDate: '',
    }),
    []
  );

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [draftFilters, setDraftFilters] = useState<FilterState>(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(initialFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Authentication state held strictly in React memory (never persisted to localStorage)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authStatusMessage, setAuthStatusMessage] = useState<string | null>(null);

  const isAuthenticated = Boolean(currentUser && authToken);

  // Sync URL and block browser Back navigation from restoring dashboard routes when unauthenticated
  useEffect(() => {
    if (!isAuthenticated) {
      if (window.location.pathname !== '/login') {
        window.history.replaceState(null, '', '/login');
      }
    }

    const handlePopState = () => {
      if (!isAuthenticated) {
        window.history.replaceState(null, '', '/login');
        return;
      }
      setActiveTab(getDashboardTabFromPath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isAuthenticated]);

  // Fetch patient records ONLY after authentication succeeds
  useEffect(() => {
    if (!isAuthenticated || !authToken) {
      setPatients([]);
      return;
    }

    let active = true;
    const loadPatients = async () => {
      try {
        const res = await fetch('/api/patients', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.status === 401 && active) {
          setCurrentUser(null);
          setAuthToken(null);
          setPatients([]);
          setAuthStatusMessage('Your session has expired. Please sign in again.');
          window.history.replaceState(null, '', '/login');
          return;
        }
        if (res.ok && active) {
          const data = await res.json();
          if (Array.isArray(data?.patients)) {
            setPatients(data.patients);
          }
        }
      } catch {
        // Keep empty state on transient fetch errors
      }
    };
    void loadPatients();
    return () => {
      active = false;
    };
  }, [isAuthenticated, authToken]);

  const navigateTab = useCallback((tab: DashboardTab) => {
    setActiveTab(tab);
    const targetPath = `/${tab}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab }, '', targetPath);
    }
  }, []);

  const hasPendingChanges = useMemo(
    () => JSON.stringify(draftFilters) !== JSON.stringify(appliedFilters),
    [draftFilters, appliedFilters]
  );

  const filteredPatients = useMemo(() => {
    return patients.filter((p) => {
      if (appliedFilters.gender !== 'All' && p.gender !== appliedFilters.gender) return false;
      if (appliedFilters.ageGroup !== 'All' && p.age_group !== appliedFilters.ageGroup) return false;
      if (appliedFilters.bloodGroup !== 'All' && p.blood_group !== appliedFilters.bloodGroup)
        return false;
      if (
        appliedFilters.medicalCondition !== 'All' &&
        p.medical_condition !== appliedFilters.medicalCondition
      )
        return false;
      if (appliedFilters.diabetes !== 'All' && p.diabetes !== appliedFilters.diabetes) return false;
      if (
        appliedFilters.smokingStatus !== 'All' &&
        p.smoking_status !== appliedFilters.smokingStatus
      )
        return false;
      if (appliedFilters.city !== 'All' && p.city !== appliedFilters.city) return false;
      if (appliedFilters.startDate && p.admission_date < appliedFilters.startDate) return false;
      if (appliedFilters.endDate && p.admission_date > appliedFilters.endDate) return false;
      return true;
    });
  }, [patients, appliedFilters]);

  const handleApplyFilters = () => {
    setAppliedFilters(draftFilters);
  };

  const handleResetFilters = () => {
    setDraftFilters(initialFilters);
    setAppliedFilters(initialFilters);
  };

  const handleDownloadCsv = () => {
    exportPatientsToCsv(filteredPatients);
  };

  const handlePatientAdded = (patient: PatientRecord) => {
    setPatients((prev) => [patient, ...prev]);
  };

  const handlePatientDeleted = (patientId: string) => {
    setPatients((prev) => prev.filter((p) => p.patient_id !== patientId));
  };

  const handleAuthSuccess = (user: AuthUser, token: string) => {
    setCurrentUser(user);
    setAuthToken(token);
    setAuthStatusMessage(null);
    setActiveTab('overview');
    window.history.replaceState({ tab: 'overview' }, '', '/overview');
  };

  const handleLogout = async () => {
    const tokenToRevoke = authToken;
    setCurrentUser(null);
    setAuthToken(null);
    setPatients([]);
    setDraftFilters(initialFilters);
    setAppliedFilters(initialFilters);
    setMobileFiltersOpen(false);
    setActiveTab('overview');
    setAuthStatusMessage('You have been logged out successfully.');
    window.history.replaceState(null, '', '/login');

    if (tokenToRevoke) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // Local session state is already cleared
      }
    }
  };

  // Authentication gate: render ONLY the Login page before login
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <div className="mb-4 text-center">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900">
            MedAnalytics
          </span>
          <p className="mt-1 text-xs text-slate-500">Medical Data Analytics Dashboard</p>
        </div>
        <div className="w-full max-w-md">
          <AuthView
            currentUser={null}
            statusMessage={authStatusMessage}
            onAuthSuccess={handleAuthSuccess}
            onLogout={handleLogout}
            onReturnToDashboard={() => navigateTab('overview')}
          />
        </div>
      </div>
    );
  }

  const showSidebar =
    activeTab === 'overview' || activeTab === 'risks' || activeTab === 'records';

  const navItems: { id: DashboardTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'risks', label: 'Risk Analytics' },
    { id: 'records', label: 'Patient Records' },
    { id: 'manage', label: 'Manage Patients' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-[57px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTab('overview')}
            className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            MedAnalytics
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`border-b-2 py-4 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-teal-600 text-teal-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="border-b-2 border-transparent py-4 text-slate-600 transition-colors hover:text-red-700 whitespace-nowrap shrink-0"
            >
              Logout
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download CSV
            </button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="flex items-center gap-4 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                  isActive ? 'text-teal-700 font-semibold' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="text-xs font-medium text-slate-600 hover:text-red-700 whitespace-nowrap shrink-0"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-57px)]">
        {showSidebar && (
          <FilterSidebar
            draftFilters={draftFilters}
            onDraftChange={setDraftFilters}
            onApply={handleApplyFilters}
            onReset={handleResetFilters}
            hasPendingChanges={hasPendingChanges}
            totalMatching={filteredPatients.length}
            totalRecords={patients.length}
            options={filterOptions}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />
        )}

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
          <div className="mx-auto max-w-[1280px] space-y-8">
            {showSidebar && (
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    Medical Data Analytics Dashboard
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Patient Healthcare Statistics and Analytics · Statistical visualization only, not a disease diagnosis system.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden whitespace-nowrap"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-teal-600" />
                    Filters
                  </button>
                  <p className="hidden text-xs text-slate-500 sm:block tabular-nums">
                    {currentUser ? (
                      <>
                        Signed in as <strong className="text-slate-900">{currentUser.username}</strong> ·{' '}
                      </>
                    ) : null}
                    Cohort: <strong className="text-slate-900">{filteredPatients.length.toLocaleString()}</strong> / {patients.length.toLocaleString()} records
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'overview' && (
              <>
                <KpiGrid patients={filteredPatients} />
                {filteredPatients.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
                    <p className="text-sm font-medium text-slate-900">
                      No patient records match the active filter combination.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Reset or broaden the sidebar filters to view charts and clinical statistics.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <AnalyticsCharts patients={filteredPatients} />
                    <HealthRiskOverview patients={filteredPatients} />
                    <PatientRecordsTable
                      patients={filteredPatients}
                      onDownloadCsv={handleDownloadCsv}
                      onResetFilters={handleResetFilters}
                    />
                  </>
                )}
              </>
            )}

            {activeTab === 'risks' && (
              <>
                <KpiGrid patients={filteredPatients} />
                <HealthRiskOverview patients={filteredPatients} />
              </>
            )}

            {activeTab === 'records' && (
              <>
                <KpiGrid patients={filteredPatients} />
                <PatientRecordsTable
                  patients={filteredPatients}
                  onDownloadCsv={handleDownloadCsv}
                  onResetFilters={handleResetFilters}
                />
              </>
            )}

            {activeTab === 'manage' && (
              <ManagePatientsView
                currentUser={currentUser}
                authToken={authToken}
                patients={patients}
                onPatientAdded={handlePatientAdded}
                onPatientDeleted={handlePatientDeleted}
                onGoToLogin={() => {
                  void handleLogout();
                }}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
