import { useNavigate } from 'react-router-dom'
import { backendEnabled } from '../../../services/backend/supabase'
import BottomNav from '../../../components/layout/BottomNav'

// A factual account of what the app stores, where it goes, and which rights the
// driver can exercise from inside the app. Written to match what the code
// actually does — if the data flows change, change this text with them.
//
// Privacy.test.mjs fails when the source contacts a host this page doesn't name.
//
// NB this is a data statement, not a reviewed legal privacy policy.
export default function Privacy() {
  const navigate = useNavigate()

  return (
    <div className="screen">
      <header className="page-head">
        <button className="auth-link" onClick={() => navigate('/settings')}>← Instellingen</button>
        <h1>Privacy en gegevens</h1>
      </header>

      <div className="content">
        <div className="card">
          <h2 className="card-title">Wat we bewaren</h2>
          <ul className="prose-list">
            <li><strong>Je profiel</strong> — naam, kenteken en (bij een account) je e-mailadres.</li>
            <li><strong>Je parkeersessies</strong> — begin- en eindtijd, duur, zone, tarief,
              geschatte kosten, kenteken, privé of zakelijk en de coördinaten van je parkeerplek.</li>
            <li><strong>Je instellingen</strong> — thema, budget, dagmaximum, vergunningszones en
              of locatie aanstaat.</li>
            <li><strong>Alleen op dit apparaat</strong> — de laatst bekende plek voor de kaart
              (afgerond op zo'n 100 meter) en of je op start- en stopvragen reageerde. Deze twee
              blijven staan tot je de websitegegevens in je browser wist.</li>
          </ul>
        </div>

        <div className="card">
          <h2 className="card-title">Waar het staat</h2>
          <p className="card-desc">
            Alles staat eerst op dit apparaat, in de opslag van je browser.
            {backendEnabled
              ? ' Met een account wordt het daarnaast gesynchroniseerd met onze server (Supabase, EU-regio), zodat je het op een ander apparaat terugziet. Alleen jij kunt bij je eigen rijen.'
              : ' Er is geen account gekoppeld, dus je gegevens verlaten dit apparaat niet.'}
          </p>
        </div>

        <div className="card">
          <h2 className="card-title">Welke diensten we gebruiken</h2>
          <p className="card-desc">
            Elke dienst waarmee de app verbinding maakt, ziet je IP-adres.
          </p>
          <ul className="prose-list">
            <li><strong>Kaarten</strong> — de kaart komt van Esri (ArcGIS). Esri ziet het gebied dat
              je bekijkt, en dat is vaak de buurt waar je bent.</li>
            <li><strong>Zoeken</strong> — zoek je een adres, dan gaat die zoekterm naar PDOK, de
              kaartdienst van de Nederlandse overheid. Vindt PDOK niets, dan gaat hij ook naar
              Nominatim van OpenStreetMap.</li>
            <li><strong>Laadpunten</strong> — de laadpuntenlaag haalt locaties op bij Open Charge Map,
              met het kaartgebied als zoekvenster. Alleen als je de laag aanzet.</li>
            <li><strong>Navigeren</strong> — tik je op Navigeer, dan openen we Google Maps, Apple
              Kaarten of Waze met je bestemming. Alleen de app die je zelf kiest.</li>
            <li><strong>Hosting</strong> — de app wordt geleverd via GitHub Pages.</li>
            <li><strong>Parkeertarieven</strong> — die zitten in de app zelf, uit open data van de RDW.
              Er gaat bij het bepalen van een tarief niets naar buiten.</li>
          </ul>
          <p className="card-desc">
            We sturen je kenteken, naam of parkeergeschiedenis naar geen van deze diensten.
          </p>
        </div>

        <div className="card">
          <h2 className="card-title">Jouw rechten</h2>
          <p className="card-desc">
            Je kunt je gegevens downloaden en je account volledig verwijderen — allebei
            bij Instellingen. Verwijderen wist ook de rijen op de server en kan niet
            ongedaan worden gemaakt.
          </p>
          <button className="btn btn-ghost" onClick={() => navigate('/settings')}>
            Naar Instellingen
          </button>
        </div>
      </div>

      <BottomNav active="settings" />
    </div>
  )
}
