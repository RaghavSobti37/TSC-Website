/*
 * Sadhu Tiwari's upcoming shows: one list for /sadhu-tiwari and /links/sadhu-tiwari.
 * tickets: paste the ticketing link to turn "Tickets coming soon" into a "Book tickets" button.
 * Shows drop off after their date. City photos are from Wikimedia Commons; their
 * licences require the credit line shown with each photo.
 */
(function (root) {
  var P = '/assets/pages/sadhu-tiwari/events/';
  var EVENTS = [
    { date: '2027-01-03', city: 'Amravati', tickets: '', photo: P + 'amravati.webp', photoAlt: 'Ekvira Devi temple, Amravati',
      credit: 'Ekvira Temple by Ranjit amravati, CC BY-SA 4.0', creditUrl: 'https://commons.wikimedia.org/wiki/File:Ekvira_Temple.jpg' },
    { date: '2027-01-09', city: 'Pune', tickets: '', photo: P + 'pune.webp', photoAlt: 'Dagdusheth Halwai Ganpati temple lit up at night, Pune',
      credit: 'Dagdusheth Ganpati by DesiBoy101, CC BY 4.0', creditUrl: 'https://commons.wikimedia.org/wiki/File:Dagadusheth_Halwai_Ganpati_Temple_illuminated_2.jpg' },
    { date: '2027-01-16', city: 'Rewa, MP', tickets: '', photo: P + 'rewa.webp', photoAlt: 'Vyankat Bhawan palace, Rewa',
      credit: 'Vyankat Bhawan by Quabizabdul, CC BY 4.0', creditUrl: 'https://commons.wikimedia.org/wiki/File:Vyankat_Bhawan.jpg' }
  ];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function upcoming() {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    return EVENTS.map(function (e) {
      var p = e.date.split('-');
      var d = new Date(+p[0], +p[1] - 1, +p[2]);
      return {
        date: e.date, city: e.city, tickets: e.tickets, photo: e.photo, photoAlt: e.photoAlt, credit: e.credit, creditUrl: e.creditUrl,
        day: d.getDate(),
        monthYear: MONTHS[d.getMonth()] + ' ' + d.getFullYear(),
        long: DAYS[d.getDay()] + ', ' + d.getDate() + ' ' + MONTHS_LONG[d.getMonth()] + ' ' + d.getFullYear(),
        when: d
      };
    }).filter(function (e) { return e.when >= today; });
  }

  // "Book tickets" link, or a "Tickets coming soon" note when there is no link yet.
  function ticketHtml(e, cls) {
    return e.tickets
      ? '<a class="' + cls + '" href="' + e.tickets + '" target="_blank" rel="noopener">Book tickets<span class="tsc-sr"> for ' + e.city + ' (opens in a new tab)</span></a>'
      : '<span class="' + cls + ' is-soon" aria-disabled="true">Tickets coming soon</span>';
  }

  root.TSC_SADHU_EVENTS = { upcoming: upcoming, ticketHtml: ticketHtml };
})(window);
