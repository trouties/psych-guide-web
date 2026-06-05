import { Clock, Database, LayoutGrid, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import A11yMenu from '@/components/A11yMenu';
import Icon from '@/components/Icon';
import Mark from '@/components/Mark';
import { useTheme } from '@/theme/useTheme';

export default function Header() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();
  const lang = i18n.resolvedLanguage === 'en' ? 'en' : 'zh-CN';

  return (
    <header className="header">
      <Link className="brand" to="/" aria-label="psych-guide">
        <Mark />
        <span className="wm">
          psych<span className="g">-guide</span>
        </span>
      </Link>

      <nav className="nav">
        <NavLink to="/" end>
          <Icon icon={LayoutGrid} size={16} />
          {t('nav.library')}
        </NavLink>
        <NavLink to="/history">
          <Icon icon={Clock} size={16} />
          {t('nav.history')}
        </NavLink>
        <NavLink to="/data">
          <Icon icon={Database} size={16} />
          {t('nav.data')}
        </NavLink>
      </nav>

      <div className="spacer" />

      <div className="seg" role="group" aria-label={t('language.label')}>
        <button
          type="button"
          className={lang === 'zh-CN' ? 'on' : ''}
          aria-pressed={lang === 'zh-CN'}
          onClick={() => void i18n.changeLanguage('zh-CN')}
        >
          中文
        </button>
        <button
          type="button"
          className={lang === 'en' ? 'on' : ''}
          aria-pressed={lang === 'en'}
          onClick={() => void i18n.changeLanguage('en')}
        >
          EN
        </button>
      </div>

      <div className="seg" role="group" aria-label={t('theme.label')}>
        <button
          type="button"
          className={theme === 'light' ? 'on' : ''}
          aria-pressed={theme === 'light'}
          aria-label={t('theme.light')}
          onClick={() => setTheme('light')}
        >
          <Icon icon={Sun} size={15} />
        </button>
        <button
          type="button"
          className={theme === 'dark' ? 'on' : ''}
          aria-pressed={theme === 'dark'}
          aria-label={t('theme.dark')}
          onClick={() => setTheme('dark')}
        >
          <Icon icon={Moon} size={15} />
        </button>
      </div>

      <A11yMenu />
    </header>
  );
}
