const dashboardDataChangedEvent = 'expense-management:dashboard-data-changed'

export function notifyDashboardDataChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(dashboardDataChangedEvent))
  }
}

export function subscribeToDashboardDataChanges(listener: () => void) {
  window.addEventListener(dashboardDataChangedEvent, listener)
  return () => window.removeEventListener(dashboardDataChangedEvent, listener)
}
