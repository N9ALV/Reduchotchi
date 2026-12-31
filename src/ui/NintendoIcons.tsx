import type { CareAction, NeedKey } from '../game/types'

interface IconProps {
  className?: string
}

/**
 * Cohesive, rounded 2-tone SVG icon set inspired by warm Nintendo / BotW UI.
 * Zero copyrighted emblems — clean, expressive shapes built for small touch buttons.
 */
export function CareIcon({ action, isSleeping = false, className }: { action: CareAction | 'story'; isSleeping?: boolean; className?: string }) {
  const cls = `ui-icon ${className ?? ''}`
  switch (action) {
    case 'feed':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M12 5C9.2 5 6.8 6.4 5.5 8.8c-1.8 3.2-1 8.4 2.1 10 1.4.7 2.8.2 4.4.2s3 .5 4.4-.2c3.1-1.6 3.9-6.8 2.1-10C17.2 6.4 14.8 5 12 5z" fill="#e8705e" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 5c.1-1.6 1.1-2.8 2.6-3.1" fill="none" stroke="#4f6e44" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12.2 4.9c1.2-1.8 3.3-2.5 5.1-1.6-1 1.7-3 2.5-5.1 1.6z" fill="#72b869" stroke="#25302e" strokeWidth="1.2" strokeLinejoin="round" />
          <ellipse cx="9.2" cy="10.2" rx="1.6" ry="2.4" fill="#ffb3a5" transform="rotate(-18 9.2 10.2)" />
        </svg>
      )
    case 'play':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M12 2.8l2.1 6.1 6.4.4-5 4 1.7 6.2L12 16l-5.2 3.5 1.7-6.2-5-4 6.4-.4z" fill="#f5c954" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 6.3l1.1 3.2 2.2.3" fill="none" stroke="#fff7d6" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'wash':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <circle cx="9.8" cy="13.5" r="5.6" fill="#9de2f5" stroke="#25302e" strokeWidth="1.6" />
          <path d="M7.6 11.4a3 3 0 0 1 2.4-1.3" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="17.2" cy="7.5" r="3.2" fill="#c7f2ff" stroke="#25302e" strokeWidth="1.5" />
          <circle cx="16.2" cy="16.8" r="2" fill="#e5faff" stroke="#25302e" strokeWidth="1.3" />
        </svg>
      )
    case 'rest':
      return isSleeping ? (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="4.8" fill="#f7ca59" stroke="#25302e" strokeWidth="1.6" />
          <path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" stroke="#c8942d" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M18.5 14.5A7.2 7.2 0 0 1 9.5 5.5a7.2 7.2 0 1 0 9 9z" fill="#b7c6f5" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16.8 4.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" fill="#f5d364" stroke="#25302e" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      )
    case 'medicine':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <rect x="9.4" y="3.2" width="5.2" height="3.2" rx="1" fill="#c9a87a" stroke="#25302e" strokeWidth="1.5" />
          <path d="M9.6 6.4h4.8l1 3a5.8 5.8 0 1 1-6.8 0z" fill="#e8fbf5" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6.8 14.4h10.4a5.2 5.2 0 0 1-10.4 0z" fill="#5bd1a0" />
          <path d="M12 12v4.6M9.7 14.3h4.6" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'cuddle':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M12 20s-7.4-4.5-7.4-10.2C4.6 6.9 6.8 5 9.3 5c1.5 0 2.3.8 2.7 1.6C12.4 5.8 13.2 5 14.7 5c2.5 0 4.7 1.9 4.7 4.8C19.4 15.5 12 20 12 20z" fill="#f27a91" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7.6 9.8c0-1.3.9-2.2 2-2.2" fill="none" stroke="#ffd8df" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'explore':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8.2" fill="#e5d9bc" stroke="#25302e" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="6" fill="#f8f2e1" />
          <path d="M15.4 8.6l-2 5.2-5 2 2-5.2z" fill="#3b9a8d" stroke="#25302e" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.2" fill="#f5c954" stroke="#25302e" strokeWidth="0.9" />
        </svg>
      )
    case 'story':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M4.5 6.4c2.7-.8 5.4-.4 7.5 1.2 2.1-1.6 4.8-2 7.5-1.2v12.1c-2.7-.8-5.4-.4-7.5 1.2-2.1-1.6-4.8-2-7.5-1.2z" fill="#f5e6bd" stroke="#25302e" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 7.6v12.1" stroke="#a68a4d" strokeWidth="1.4" />
          <path d="M12 11.2l1.6 1.9-1.6 1.9-1.6-1.9z" fill="#5bd1c0" stroke="#25302e" strokeWidth="1" />
        </svg>
      )
  }
}

export function StatIcon({ need, className }: { need: NeedKey; className?: string }) {
  const cls = `stat-svg ${className ?? ''}`
  switch (need) {
    case 'hunger':
      return (
        <svg viewBox="0 0 16 16" className={cls} aria-hidden="true">
          <circle cx="8" cy="9" r="5" fill="#e8705e" stroke="#25302e" strokeWidth="1.3" />
          <path d="M8 4c.4-1.5 1.5-2.2 2.6-2.2" fill="none" stroke="#4f8247" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'joy':
      return (
        <svg viewBox="0 0 16 16" className={cls} aria-hidden="true">
          <path d="M8 2l1.7 4.2 4.3.3-3.3 2.8 1 4.2L8 11.2l-3.7 2.3 1-4.2L2 6.5l4.3-.3z" fill="#f5c954" stroke="#25302e" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )
    case 'hygiene':
      return (
        <svg viewBox="0 0 16 16" className={cls} aria-hidden="true">
          <path d="M8 2.2C6 5.4 3.5 7.7 3.5 10.1a4.5 4.5 0 0 0 9 0C12.5 7.7 10 5.4 8 2.2z" fill="#7dd6f2" stroke="#25302e" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )
    case 'energy':
      return (
        <svg viewBox="0 0 16 16" className={cls} aria-hidden="true">
          <path d="M9.4 1.8L4 9h3.8l-1.2 5.2L12 7H8.2z" fill="#ffd966" stroke="#25302e" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )
    case 'health':
      return (
        <svg viewBox="0 0 16 16" className={cls} aria-hidden="true">
          <path d="M8 13.6S2.6 10.4 2.6 6.4A3.1 3.1 0 0 1 8 4.4a3.1 3.1 0 0 1 5.4 2c0 4-5.4 7.2-5.4 7.2z" fill="#f26b82" stroke="#25302e" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      )
  }
}

export function NavIcon({ tab }: { tab: 'pet' | 'games' | 'growth' | 'settings' }) {
  switch (tab) {
    case 'pet':
      return (
        <svg viewBox="0 0 24 24" className="nav-svg" aria-hidden="true">
          <circle cx="12" cy="13.2" r="6.2" fill="currentColor" opacity="0.2" />
          <path d="M7.5 8.5L6.6 4.6l3.4 2.1M16.5 8.5l.9-3.9-3.4 2.1" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="13.2" r="6" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="9.8" cy="12.8" r="1" fill="currentColor" />
          <circle cx="14.2" cy="12.8" r="1" fill="currentColor" />
        </svg>
      )
    case 'games':
      return (
        <svg viewBox="0 0 24 24" className="nav-svg" aria-hidden="true">
          <path d="M12 3.6l2.3 5.7 6.1.4-4.7 4 1.5 6L12 16.5l-5.2 3.2 1.5-6-4.7-4 6.1-.4z" fill="currentColor" opacity="0.2" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
        </svg>
      )
    case 'growth':
      return (
        <svg viewBox="0 0 24 24" className="nav-svg" aria-hidden="true">
          <path d="M12 20V10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 12c-4.5.2-6.5-2.6-6.5-6.2 3.6 0 6.3 2.1 6.5 6.2z" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 10.5c3.8.2 6-2 6-5.2-3.4 0-5.8 1.6-6 5.2z" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      )
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" className="nav-svg" aria-hidden="true">
          <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="7" r="2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="10" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="18" cy="17" r="2" fill="none" stroke="currentColor" strokeWidth="1.9" />
        </svg>
      )
  }
}

export function HeaderIcon({ kind, className }: IconProps & { kind: 'debug' | 'guide' | 'music-on' | 'music-off' }) {
  const cls = `header-svg ${className ?? ''}`
  switch (kind) {
    case 'debug':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      )
    case 'guide':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M9.6 9.4a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.3 1-1.3 1.9" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="16.6" r="1" fill="currentColor" />
        </svg>
      )
    case 'music-on':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M9 17V6l10-2v11" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="6.8" cy="17.2" r="2.4" fill="currentColor" />
          <circle cx="16.8" cy="15.2" r="2.4" fill="currentColor" />
        </svg>
      )
    case 'music-off':
      return (
        <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
          <path d="M11 17V6l7-1.4v3" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="8.8" cy="17.2" r="2.4" fill="currentColor" />
          <path d="M4.5 4.5l15 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
  }
}
