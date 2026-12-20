function Icon({ name, size = 20, strokeWidth = 1.8 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  const icons = {
    search: <><circle cx="11" cy="11" r="6" /><path d="M16 16l4 4" /></>,
    home: <><path d="M3 11l9-7 9 7" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
    searchUser: <><circle cx="10" cy="8" r="3" /><path d="M4 20c.5-4 2.5-6 6-6 2 0 3.6.7 4.7 2" /><circle cx="17" cy="16" r="3" /><path d="M19 18l3 3" /></>,
    layers: <><path d="M12 2l9 5-9 5-9-5 9-5z" /><path d="M3 12l9 5 9-5" /><path d="M3 17l9 5 9-5" /></>,
    document: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v5h5M9 12h6M9 16h6" /></>,
    message: <><path d="M4 4h16v13H9l-5 4v-4H4z" /><path d="M8 10h8M8 14h5" /></>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a2 2 0 00.4 2.2l.1.1-1.8 1.8-.1-.1a2 2 0 00-2.2-.4 2 2 0 00-1.2 1.8V20h-3v-.6A2 2 0 0010.4 18a2 2 0 00-2.2.4l-.1.1-1.8-1.8.1-.1A2 2 0 006.8 14a2 2 0 00-1.8-1.2H4v-3h.6A2 2 0 006 8.6a2 2 0 00-.4-2.2l-.1-.1L7.3 4.5l.1.1A2 2 0 009.6 5a2 2 0 001.2-1.8V3h3v.2A2 2 0 0015 5a2 2 0 002.2-.4l.1-.1 1.8 1.8-.1.1A2 2 0 0018.6 8a2 2 0 001.8 1.2h.6v3h-.6A2 2 0 0019.4 15z" /></>,
    globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
    bell: <><path d="M18 8a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    filter: <><path d="M4 5h16M7 12h10M10 19h4" /><circle cx="8" cy="5" r="1.5" fill="white" /><circle cx="15" cy="12" r="1.5" fill="white" /></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1116 0z" /><circle cx="12" cy="10" r="2.5" /></>,
    star: <path d="M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="M7 15l4-4 3 2 6-7" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    tag: <><path d="M20 13l-7 7-10-10V3h7z" /><circle cx="7.5" cy="7.5" r="1" /></>,
    box: <><path d="M12 2l9 5-9 5-9-5 9-5z" /><path d="M3 7v10l9 5 9-5V7M12 12v10" /></>,
    chat: <><path d="M4 4h16v13H9l-5 4v-4H4z" /><circle cx="9" cy="10" r=".5" fill="currentColor" /><circle cx="12" cy="10" r=".5" fill="currentColor" /><circle cx="15" cy="10" r=".5" fill="currentColor" /></>,
    arrow: <><path d="M5 12h14M14 7l5 5-5 5" /></>,
    chevron: <path d="M9 18l6-6-6-6" />,
    sparkle: <><path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="M8 12l3 3 5-6" /></>,
    dots: <><circle cx="12" cy="5" r=".8" fill="currentColor" /><circle cx="12" cy="12" r=".8" fill="currentColor" /><circle cx="12" cy="19" r=".8" fill="currentColor" /></>,
    paperclip: <path d="M21 11.5l-8.5 8.5a6 6 0 01-8.5-8.5l9-9a4 4 0 015.7 5.7l-9 9a2 2 0 01-2.8-2.8l8.5-8.5" />,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-4-4L5 21" /></>,
    close: <path d="M18 6L6 18M6 6l12 12" />,
  }

  return <svg {...common}>{icons[name] || icons.document}</svg>
}

export default Icon
