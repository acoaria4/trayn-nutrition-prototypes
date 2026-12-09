let refreshDesktop;

export function setMotionRefresh(refresh) {
  refreshDesktop = refresh;
}

export function requestMotionRefresh() {
  refreshDesktop?.();
}
