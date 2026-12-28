const icon = content => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + content + '</svg>';
export const icons = {
  triangle: icon('<path fill="currentColor" stroke="none" d="M5 4.9A2 2 0 0 1 8 3.2l12 7.1a2 2 0 0 1 0 3.4L8 20.8A2 2 0 0 1 5 19Z"/>'),
  spark: icon('<path d="M9.5 3c.9 6.7 2 7.9 8.5 9.5-6.5 1.6-7.6 2.8-8.5 9.5C8.5 15.3 7 14.1 1 12.5 7 10.9 8.5 9.7 9.5 3Z" fill="currentColor" stroke="none"/><path d="M18 2v6m-3-3h6m-2 11v4m-2-2h4"/>'),
  book: icon('<path d="M12 6Q8 3 2 4.8V20Q7 18 12 21Q17 18 22 20V4.8Q16 3 12 6ZM12 6v15"/>'),
  globe: icon('<circle cx="12" cy="12" r="9.5"/><path d="M3 9h3l3 3-1 2 4 2v5M9 3.2l2 3.3L9 8 7 7M20.5 8h-5l-2 3 2 3h2l1 5"/>'),
  trophy: icon('<path d="M7 3h10v6a5 5 0 1 1-10 0ZM7 5H2v1c0 3.4 2 5 5.3 5M17 5h5v1c0 3.4-2 5-5.3 5M12 14v4m-4 3h8m-6-3h4l2 3H8Z"/>'),
  arrow: icon('<path d="M4 12h16m-7-7 7 7-7 7"/>'),
  external: icon('<path d="M5 19 19 5M6 5h13v13"/>'),
  cross: icon('<path d="M6 6l12 12M6 18 18 6"/>'),
  mailIcon: icon('<rect x="2" y="4.5" width="20" height="15" rx="3"/><path d="m3 6 7.2 6a2.8 2.8 0 0 0 3.6 0L21 6"/>'),
  pin: icon('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>')
};
