import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { useReveal } from '../../hooks/useReveal';
import KbachTitle from '../../components/restaurant/KbachTitle';
import { useLanguage } from '../../context/LanguageContext';

const PILLARS = [
  {
    num: '01',
    title: 'Hand-Pounded Craft',
    desc: 'Every morning begins with mortar and pestle — fresh lemongrass, galangal, turmeric, and kaffir lime pounded into fragrant golden and green kroeung.',
  },
  {
    num: '02',
    title: 'Single-Origin Cambodian Sourcing',
    desc: 'We work directly with coastal fishers in Kep, pepper farmers in Kampot, palm-sugar artisans in Kampong Speu, and small-plot herb growers along the Mekong.',
  },
  {
    num: '03',
    title: 'The Circular Walnut Table',
    desc: 'Twelve guests share one sculptural round table. Dishes are plated in warm stoneware and turned smoothly toward each diner so the evening unfolds as one shared ritual.',
  },
];

const REGIONS = [
  { region: 'Kampot', specialty: 'Fresh green & black peppercorns' },
  { region: 'Kep Coast', specialty: 'Line-caught blue swimmer crab' },
  { region: 'Mekong River', specialty: 'Wild freshwater fish & lotus' },
  { region: 'Kampong Speu', specialty: 'Slow-reduced artisan palm sugar' },
];

function About() {
  const pageRef = useRef(null);
  const { isKhmer, t } = useLanguage();
  useReveal(pageRef, []);

  const stats = isKhmer
    ? [
        { value: '០៨', label: 'ឈុតម្ហូបប្រណីតខ្មែរ' },
        { value: '១២', label: 'ភ្ញៀវក្នុងមួយរាត្រី' },
        { value: '០១', label: 'តុឈើវ៉ាល់ណាត់រាងមូល' },
        { value: '100%', label: 'គ្រឿងផ្សំក្នុងស្រុកខ្មែរ' },
      ]
    : [
        { value: '08', label: 'Khmer tasting courses' },
        { value: '12', label: 'Guests per evening' },
        { value: '01', label: 'Circular walnut table' },
        { value: '100%', label: 'Cambodian provenance' },
      ];

  const pillarsList = isKhmer
    ? [
        { num: '01', title: 'មរតក និងសិប្បកម្ម', desc: 'គ្រឿងបុកផ្ទាល់ដៃ អង្ករលីង និងទឹកសម្លរម្ងាស់យ៉ាងល្អិតល្អន់តាមរូបមន្តបុរាណខ្មែរ។' },
        { num: '02', title: 'ប្រភពធម្មជាតិកម្ពុជា', desc: 'ក្តាមសមុទ្រកែប ត្រីទន្លេមេគង្គ ម្រេចកំពត និងស្ករត្នោតកំពង់ស្ពឺសុទ្ធ។' },
        { num: '03', title: 'តុអាហាររួមគ្នា', desc: 'រាល់មុខម្ហូបត្រូវបានបង្វិលយ៉ាងរលូនលើតុឈើវ៉ាល់ណាត់ ដើម្បីភ្ជាប់ទំនាក់ទំនងភ្ញៀវគ្រប់រូប។' },
      ]
    : PILLARS;

  const regionsList = isKhmer
    ? [
        { region: 'ខេត្តកំពត', specialty: 'ម្រេចខ្ចី និងម្រេចខ្មៅសុទ្ធ' },
        { region: 'សមុទ្រកែប', specialty: 'ក្តាមសេះស្រស់ប្រចាំថ្ងៃ' },
        { region: 'ទន្លេមេគង្គ', specialty: 'ត្រីទឹកសាបធម្មជាតិ និងផ្កាឈូក' },
        { region: 'កំពង់ស្ពឺ', specialty: 'ស្ករត្នោតធម្មជាតិដាំផ្ទាល់ដៃ' },
      ]
    : REGIONS;

  return (
    <div ref={pageRef}>
      {/* Editorial Hero */}
      <header className="nh-page-hero" style={{ paddingBottom: 'clamp(48px, 6vw, 84px)' }}>
        <div className="nh-container">
          <KbachTitle text="អំពីភោជនីយដ្ឋានយក្ស" />
          <span className="nh-label" style={{ display: 'block', marginTop: 12 }} data-reveal>
            {isKhmer ? 'អំពីភោជនីយដ្ឋាន យក្ស · ភ្នំពេញ' : 'About YEAK · Phnom Penh'}
          </span>
          <h1 className="nh-h1" style={{ maxWidth: '17ch' }} data-reveal>
            {isKhmer ? <>មរតករសជាតិខ្មែរ បម្រើលើ <em>តុតែមួយ</em></> : <>Khmer heritage, served at a <em>single table</em></>}
          </h1>
          <p className="nh-lead" style={{ maxWidth: '58ch' }} data-reveal>
            {isKhmer
              ? 'ស្ថិតនៅមាត់ទន្លេមេគង្គ វិថីស៊ីសុវត្ថិ ភោជនីយដ្ឋាន យក្ស (YEAK) រំលេចម្ហូបរាជវាំង និងម្ហូបប្រពៃណីខ្មែរឡើងវិញ ជាបទពិសោធន៍អាហារប្រណីត ៨ មុខដ៏ស្ងប់ស្ងាត់។'
              : 'Overlooking the Mekong riverfront on Sisowath Quay, YEAK reimagines royal and everyday Cambodian cuisine as an intimate, unhurried eight-course tasting experience.'}
          </p>

          <div
            data-reveal-stagger
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: 24,
              marginTop: 48,
              paddingTop: 32,
              borderTop: '1px solid var(--nh-line)',
            }}
          >
            {stats.map((stat) => (
              <div key={stat.label}>
                <strong style={{ fontFamily: 'var(--nh-serif)', fontSize: 44, fontWeight: 400, color: 'var(--nh-gold-bright)', lineHeight: 1, display: 'block' }}>
                  {stat.value}
                </strong>
                <span style={{ fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'var(--nh-gray)', marginTop: 8, display: 'block' }}>
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Chef & Philosophy */}
      <section className="nh-section">
        <div className="nh-container nh-story__grid">
          <div className="nh-story__imgs">
            <div className="nh-story__img nh-story__img--a">
              <img src="/img/menu/khmer-01.jpg" alt="Amok Trey — Royal Khmer Fish Amok" data-parallax="6" loading="lazy" />
            </div>
            <div className="nh-story__img nh-story__img--b">
              <img src="/img/menu/khmer-09.jpg" alt="Kdam Chaa — Kep Crab with Kampot Pepper" data-parallax="10" loading="lazy" />
            </div>
          </div>

          <div style={{ display: 'grid', gap: 22 }}>
            <span className="nh-label" data-reveal>{isKhmer ? 'ផ្ទះបាយ និងមេចុងភៅ' : 'The Kitchen & Chef'}</span>
            <h2 className="nh-h2" data-reveal>
              {isKhmer ? <>ភាពផ្ចិតផ្ចង់ និង <em>ការចងចាំដ៏ជ្រាលជ្រៅ</em></> : <>Quiet precision, <em>deep memory</em></>}
            </h2>
            <p className="nh-lead" data-reveal>
              {isKhmer
                ? 'ដឹកនាំដោយមេចុងភៅ សុភា វណ្ណ ផ្ទះបាយរបស់យើងភ្ជាប់ភាពកក់ក្ដៅនៃម្ហូបគ្រួសារខ្មែរ ជាមួយបច្ចេកទេសម្ហូបប្រណីតសម័យថ្មី។ ទឹកស៊ុបត្រូវបានរម្ងាស់ ១២ ម៉ោង ក្រឡានដុតលើភ្លើងធ្យូង និងគ្រឿងបុកស្រស់រៀងរាល់ថ្ងៃ។'
                : 'Led by Chef Sophea Vann, our kitchen bridges the warmth of Cambodian family tables with the discipline of contemporary fine dining. Broths are clarified for twelve hours; bamboo sticky rice is roasted over live hardwood embers; kroeung is pounded fresh before every service.'}
            </p>
            <blockquote className="nh-quote" data-reveal>
              {isKhmer
                ? '«ម្ហូបខ្មែរមិនត្រូវការការលាក់បាំងឡើយ។ គ្រាន់តែផ្ដល់ពេលវេលា ភ្លើង និងភាពផ្ចិតផ្ចង់ដល់គ្រឿងផ្សំធម្មជាតិដ៏ល្អឯក ហើយទុកឲ្យតុអាហារភ្ជាប់មនុស្សមកជិតគ្នា។»'
                : '“Cambodian cooking needs no disguise. Give extraordinary local ingredients patience, fire, and stillness — and let the table bring people close.”'}
              <small>{isKhmer ? 'មេចុងភៅ សុភា វណ្ណ · មេចុងភៅប្រតិបត្តិ និងស្ថាបនិក' : 'Chef Sophea Vann · Executive Chef & Founder'}</small>
            </blockquote>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }} data-reveal>
              <Link to="/shop" className="nh-btn nh-btn--gold">
                {t('nav.menu')} <ArrowRight size={14} />
              </Link>
              <Link to="/location" className="nh-link-arrow">
                <MapPin size={14} /> {isKhmer ? 'មកទស្សនាវិថីស៊ីសុវត្ថិ' : 'Visit Sisowath Quay'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Three Pillars */}
      <section className="nh-section" style={{ borderTop: '1px solid var(--nh-line)', background: 'linear-gradient(180deg, #11100e 0%, var(--nh-black) 100%)' }}>
        <div className="nh-container">
          <div className="nh-section-head">
            <div data-reveal>
              <span className="nh-label">{isKhmer ? 'ទស្សនវិជ្ជា' : 'Philosophy'}</span>
              <h2 className="nh-h2">{isKhmer ? <>របៀបដែលរាត្រី <em>ចាប់ផ្ដើម</em></> : <>How the evening <em>unfolds</em></>}</h2>
            </div>
          </div>

          <div className="nh-grid nh-grid--3" data-reveal-stagger>
            {pillarsList.map((p) => (
              <article key={p.num} className="nh-form-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <span style={{ fontFamily: 'var(--nh-serif)', fontStyle: 'italic', fontSize: 34, color: 'var(--nh-gold)', lineHeight: 1 }}>
                  {p.num}
                </span>
                <h3 className="nh-h3">{p.title}</h3>
                <p className="nh-muted" style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>{p.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cambodian Provenance Strip */}
      <section className="nh-section" style={{ paddingTop: 0 }}>
        <div className="nh-container">
          <div className="nh-form-card" style={{ padding: 'clamp(28px, 4vw, 52px)' }} data-reveal>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 32 }}>
              <div>
                <span className="nh-label">{isKhmer ? 'ប្រភពគ្រឿងផ្សំកម្ពុជា' : 'Cambodian Provenance'}</span>
                <h2 className="nh-h2" style={{ fontSize: 'clamp(30px, 3.6vw, 50px)', marginTop: 10 }}>
                  {isKhmer ? <>ពីសមុទ្រ ទន្លេ និង <em>តំបន់ខ្ពង់រាប</em></> : <>From coast, river &amp; <em>highland</em></>}
                </h2>
              </div>
              <Link to="/reservation" className="nh-btn nh-btn--gold">
                {t('nav.reserve')} <ArrowRight size={14} />
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24, borderTop: '1px solid var(--nh-line)', paddingTop: 28 }}>
              {regionsList.map((item) => (
                <div key={item.region}>
                  <strong style={{ fontFamily: 'var(--nh-serif)', fontStyle: 'italic', fontSize: 26, fontWeight: 400, color: 'var(--nh-ivory)', display: 'block' }}>
                    {item.region}
                  </strong>
                  <span style={{ fontSize: 13, color: 'var(--nh-gray-soft)', marginTop: 4, display: 'block' }}>
                    {item.specialty}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;
