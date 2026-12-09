import 'flag-icons/css/flag-icons.min.css'
import './CountryFlag.css'

export default function CountryFlag({ flagCode }) {
  return <span className={`country-flag fi${flagCode ? ` fi-${flagCode}` : ''}`} aria-hidden="true" />
}
