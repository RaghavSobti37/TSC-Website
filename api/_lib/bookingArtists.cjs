// Bookable artists: one entry per artist drives /book/<slug> (scripts/generate-booking-pages.cjs),
// booking validation in /api/query and the admin enquiry counts.
// Add an artist here, run `node scripts/generate-booking-pages.cjs`, and the page, sitemap entry
// and form are ready. `taskmasterName` must match the artist's project name in Taskmaster.
module.exports = [
  {
    slug: 'sadhu-tiwari',
    name: 'Sadhu Tiwari',
    taskmasterName: 'Sadhu Tiwari',
    kind: 'Person',
    profileUrl: '/sadhu-tiwari',
    image: '/assets/pages/sadhu-tiwari/stage-live.webp',
    thumb: '/assets/pages/sadhu-tiwari/cutout.webp',
    shareImage: '/assets/pages/sadhu-tiwari/share.jpg',
    imageAlt: 'Sadhu Tiwari singing live on stage',
    role: 'Film composer and singer-songwriter',
    pageTitle: 'Book Sadhu Tiwari for Live Shows & Events',
    metaDescription:
      'Book Sadhu Tiwari, the film composer and voice behind Parvati from Hanuman Ansh, for concerts, festivals, devotional nights, weddings and corporate events. Send a booking request to The Shakti Collective.',
    intro:
      "A professor-turned film composer and singer-songwriter, Sadhu Tiwari brings together India's spiritual and folk traditions with the sound of modern music. Best known for Parvati from Hanuman Ansh, his original compositions and powerful live performances connect with audiences across generations.",
    liveNote:
      'His live performances go beyond a conventional concert: an immersive, high-energy experience where devotion, emotion and collective celebration bring audiences closer to the Divine.',
    highlights: [
      'Best Music Director, Jagran Film Festival Awards 2026 (Hanuman Ansh)',
      '1B+ plays on Hanuman Ansh’s “Parvati” across social media',
      '4.4M+ monthly listeners on Spotify',
    ],
    formats: [
      'Concerts and music festivals',
      'Devotional and bhajan nights',
      'Corporate and private events',
      'Weddings and celebrations',
      'College fests',
      'Brand and film collaborations',
    ],
    sameAs: [
      'https://www.instagram.com/sadhutiwari/',
      'https://music.youtube.com/channel/UC_Cu0MvhHPmxaLOk3xlABgw',
      'https://open.spotify.com/artist/3O1k8nK9y1xTzGpKnLyLEi',
      'https://music.apple.com/in/artist/sadhu-tiwari/1449829878',
    ],
    genres: ['Devotional', 'Indian folk', 'Film music'],
  },
  {
    slug: 'yugm',
    name: 'YUGM',
    taskmasterName: 'YUGM',
    kind: 'MusicGroup',
    profileUrl: '/yugm',
    image: '/assets/pages/yugm/booking.jpg',
    imageAlt: 'Abhishek and Mayank of YUGM with guitar and flute',
    role: 'Jaipur folk-fusion band',
    pageTitle: 'Book YUGM, Jaipur Folk-Fusion Band, for Events',
    metaDescription:
      'Book YUGM, the Jaipur folk-fusion band of Abhishek and Mayank, for concerts, festivals, college fests, corporate shows and weddings. Send a booking request to The Shakti Collective.',
    intro:
      "Bringing India's traditional roots into contemporary folk fusion, YUGM tells powerful stories about water, gender, culture and hope through soulful music and magnetic stagecraft.",
    liveNote:
      'Founded in 2016 by Abhishek (vocals, guitar) and Mayank (flute, sound design), YUGM pairs folk melodies with modern arrangements on stage.',
    highlights: [
      'Live performance for Rajasthan Royals at IPL 2025',
      'Nominated for the Filmfare Awards 2023, Best Album',
      'Music featured in Netflix’s Mismatched, Seasons 2 and 3',
    ],
    formats: [
      'Concerts and music festivals',
      'College fests',
      'Corporate and private events',
      'Weddings and celebrations',
      'Brand collaborations',
    ],
    sameAs: [
      'https://www.instagram.com/yugmofficial/',
      'https://www.youtube.com/@yugmofficial5231',
      'https://open.spotify.com/artist/43uEANXUn0eOJrYKfjq2DL',
    ],
    genres: ['Folk fusion', 'Indie'],
  },
];
