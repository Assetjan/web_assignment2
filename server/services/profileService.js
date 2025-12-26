import axios from "axios";

export async function buildProfilePayload() {
  // const user = await fetchRandomUser();
  const user = {
    firstName: "John",
    lastName: "Doe",
    gender: "N/A",
    age: "N/A",
    dateOfBirth: null,
    picture: "",
    location: { city: "Astana", country: "Kazakhstan", address: "N/A" }
  };


  const country = await fetchCountryDetails(user.location.country);

  const rates = await fetchExchangeRates(country.currency?.code);

  const news = await fetchNewsHeadlines(user.location.country);

  return {
    user,
    country,
    exchangeRates: rates,
    news,
    fetchedAt: new Date().toISOString()
  };
}

async function fetchRandomUser() {
  const url = "https://randomuser.me/api/";
  const { data } = await axios.get(url, { timeout: 15000 });

  const u = data?.results?.[0];
  if (!u) throw new Error("RandomUser API returned empty results");

  const streetNumber = u.location?.street?.number ?? "";
  const streetName = u.location?.street?.name ?? "";
  const fullAddress = [streetName, streetNumber].filter(Boolean).join(" ");

  return {
    firstName: u.name?.first ?? "N/A",
    lastName: u.name?.last ?? "N/A",
    gender: u.gender ?? "N/A",
    picture: u.picture?.large ?? "",
    age: u.dob?.age ?? null,
    dateOfBirth: u.dob?.date ?? null,
    location: {
      city: u.location?.city ?? "N/A",
      country: u.location?.country ?? "N/A",
      address: fullAddress || "N/A"
    }
  };
}

async function fetchCountryDetails(countryName) {
  const apiKey = process.env.RESTCOUNTRIES_API_KEY || "";

  const urlExact = `https://restcountries.com/v3.1/name/${encodeURIComponent(
    countryName
  )}?fullText=true`;

  let resp;
  try {
    resp = await axios.get(urlExact, {
      timeout: 15000,
      headers: apiKey ? { "X-API-KEY": apiKey } : undefined
    });
  } catch {
    const urlLoose = `https://restcountries.com/v3.1/name/${encodeURIComponent(
      countryName
    )}`;
    resp = await axios.get(urlLoose, {
      timeout: 15000,
      headers: apiKey ? { "X-API-KEY": apiKey } : undefined
    });
  }

  const c = Array.isArray(resp.data) ? resp.data[0] : null;
  if (!c) {
    return {
      name: countryName,
      capital: "N/A",
      languages: [],
      currency: null,
      flag: null
    };
  }

  const languagesObj = c.languages || {};
  const languages = Object.values(languagesObj);

  const currenciesObj = c.currencies || {};
  const currencyCode = Object.keys(currenciesObj)[0] || null;
  const currencyName = currencyCode ? currenciesObj[currencyCode]?.name : null;

  return {
    name: c.name?.common ?? countryName,
    capital: Array.isArray(c.capital) ? c.capital[0] : (c.capital ?? "N/A"),
    languages,
    currency: currencyCode
      ? { code: currencyCode, name: currencyName || currencyCode }
      : null,
    flag: {
      png: c.flags?.png ?? "",
      svg: c.flags?.svg ?? "",
      alt: c.flags?.alt ?? ""
    }
  };
}

async function fetchExchangeRates(baseCurrencyCode) {
  const key = process.env.EXCHANGE_RATE_API_KEY || "";
  if (!key) {
    return {
      base: baseCurrencyCode || "N/A",
      comparedTo: { USD: null, KZT: null },
      note: "EXCHANGE_RATE_API_KEY not set in .env"
    };
  }

  if (!baseCurrencyCode) {
    return {
      base: "N/A",
      comparedTo: { USD: null, KZT: null },
      note: "Currency not available for this country"
    };
  }

  const url = `https://v6.exchangerate-api.com/v6/${encodeURIComponent(
    key
  )}/latest/${encodeURIComponent(baseCurrencyCode)}`;

  const { data } = await axios.get(url, { timeout: 15000 });

  const conv = data?.conversion_rates || {};
  const usd = conv["USD"] ?? null;
  const kzt = conv["KZT"] ?? null;

  return {
    base: baseCurrencyCode,
    comparedTo: { USD: usd, KZT: kzt },
    note: null
  };
}

async function fetchNewsHeadlines(countryName) {
  const key = process.env.NEWS_API_KEY || "";
  if (!key) {
    return {
      query: countryName,
      articles: [],
      note: "NEWS_API_KEY not set in .env"
    };
  }

  const url = "https://newsapi.org/v2/everything";
  const params = {
    q: `"${countryName}"`,
    language: "en",
    pageSize: 20,
    sortBy: "publishedAt"
  };

  const { data } = await axios.get(url, {
    timeout: 15000,
    params,
    headers: { "X-Api-Key": key }
  });

  const raw = Array.isArray(data?.articles) ? data.articles : [];
  const wanted = raw
    .filter(a => (a?.title || "").toLowerCase().includes(countryName.toLowerCase()))
    .slice(0, 5)
    .map(a => ({
      title: a.title || "Untitled",
      description: a.description || "",
      url: a.url || "#",
      image: a.urlToImage || "",
      source: a.source?.name || ""
    }));

  return {
    query: countryName,
    articles: wanted,
    note: wanted.length ? null : "No matching headlines found (try another random user)."
  };
}
