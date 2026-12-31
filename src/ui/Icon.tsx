const PATHS = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm4.8 11.3L20 20',
  layers: 'm12 3 9 5-9 5-9-5 9-5Zm-9 9.5 9 5 9-5M3 17l9 5 9-5',
  crew: 'M12 3v13M12 4c4 1 6.500 3.500 7 8h-7M12 6c-3 1-5 3-5.500 6H12M3 16h18l-2.500 5h-13L3 16Z',
  poster: 'M5 3h14v18H5zM8.500 6.500h7M9 10h6v5H9zM8.500 18h7',
  book: 'M12 6c-3-2.500-6-2.500-9-1.500v14c3-1 6-1 9 1.500 3-2.500 6-2.500 9-1.500v-14c-3-1-6-1-9 1.500ZM12 6v14',
  sound: 'M4 9.500v5h4l5 4v-13l-5 4H4ZM16.500 9c1.500 1.800 1.500 4.200 0 6M19 6.500c3 3.200 3 7.800 0 11',
  mute: 'M4 9.500v5h4l5 4v-13l-5 4H4ZM17 9.500l5 5M22 9.500l-5 5',
  gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM8 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  share: 'M12 15V3M7.500 7 12 3l4.500 4M5 12v8h14v-8',
  check: 'm4 12.500 5.500 5.500L20 6.500',
  close: 'M5 5l14 14M19 5 5 19',
  play: 'M7 4.500v15l12-7.500-12-7.500Z',
  pause: 'M8 5v14M16 5v14',
  next: 'M5 5v14l9-7-9-7ZM18 5v14',
  prev: 'M19 5v14l-9-7 9-7ZM6 5v14',
  back: 'M15 4 7 12l8 8',
  on: 'm9 4 8 8-8 8',
  note: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 9l11-2',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9S9 6 12 3Z',
  quiz: 'M7 8.500a5 5 0 1 1 7.800 4.100C13 13.800 12 14.700 12 16.500M12 21v.1',
  medal: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM8.500 14 7 21.500l5-2.500 5 2.500L15.500 14',
  spark: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200L12 3Z',
  versus: 'M3 8h17M16 4l4 4-4 4M21 16H4M8 12l-4 4 4 4',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Zm9.500-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
}
export type IconName = keyof typeof PATHS
export const Icon = ({ name, size = 22 }: { name: IconName; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
)
