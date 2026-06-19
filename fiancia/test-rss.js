const fetchRss = async (url) => {
  try {
    const res = await fetch(url);
    const text = await res.text();
    console.log(url, text.substring(0, 300));
  } catch (e) {
    console.log(url, e.message);
  }
};
Promise.all([
  fetchRss('https://g1.globo.com/rss/g1/economia/'),
  fetchRss('https://www.infomoney.com.br/feed/'),
  fetchRss('https://valor.globo.com/rss/valor')
]);
