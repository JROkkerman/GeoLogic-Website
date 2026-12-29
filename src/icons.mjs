const icon = content => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + content + '</svg>';
export const icons = {
  wrist: icon('<rect x="5" y="5" width="14" height="14" rx="4"/><path d="m8 5 1-3h6l1 3M8 19l1 3h6l1-3m5-10v3"/>'),
  messagesIcon: icon('<path d="M21.5 11.2c0 4.5-4.1 8.2-9.5 8.2-1.3 0-2.6-.2-3.7-.6L3 21l1.6-4.5a7.5 7.5 0 0 1-2.1-5.3C2.5 6.7 6.6 3 12 3s9.5 3.7 9.5 8.2Z"/>'),
  saveIcon: icon('<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'),
  playIcon: icon('<circle cx="12" cy="12" r="9.5"/><path d="M10 8v8l6-4Z" fill="currentColor" stroke-linejoin="round"/>'),
  house: icon('<path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9"/>'),
  globeIcon: icon('<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>'),
  picture: icon('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.5"/><path d="m4 18 5-4 3 2 4-5 5 5"/>'),
  suitcase: icon('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M9 6V4q0-1 1-1h4q1 0 1 1v2M8 6v14m8-14v14"/>'),
  replay: icon('<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>'),
  shirt: icon('<path d="m8 3-6 3.5L4 12l3-1v10h10V11l3 1 2-5.5L16 3a4 4 0 0 1-8 0Z"/>'),
  shareIcon: icon('<path d="M12 14V2m-4 4 4-4 4 4M8 9H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-3"/>'),
  appPhone: icon('<rect x="5.5" y="2" width="13" height="20" rx="3"/><path d="M10 5h4m-3 14h2"/>'),
  book: icon('<path d="M12 6Q8 3 2 4.8V20Q7 18 12 21Q17 18 22 20V4.8Q16 3 12 6ZM12 6v15"/>'),
  external: icon('<path d="M5 19 19 5M6 5h13v13"/>'),
  mailIcon: icon('<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 7.2 6a2.8 2.8 0 0 0 3.6 0L21 6"/>'),
  tablet: icon('<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M10 19h4"/>'),
  duo: icon('<rect x="1.5" y="4" width="21" height="16" rx="3"/><path d="M12 4v16"/>'),
  trophy: icon('<path d="M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2v1q0 5 5 5m11-6h4v1q0 5-5 5m-5 3v4m-5 3h10m-9 0 2-3h4l2 3"/>'),
  expand: icon('<path d="M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6"/>'),
  closeIcon: icon('<path d="m6 6 12 12M6 18 18 6"/>'),
  widgetIcon: icon('<rect x="2" y="2" width="20" height="9" rx="2.5"/><rect x="2" y="15" width="8" height="7" rx="2"/><rect x="14" y="15" width="8" height="7" rx="2"/>')
};
