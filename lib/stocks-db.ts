export interface IndianStock {
  symbol: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  sector: string;
}

export const INDIAN_STOCKS: IndianStock[] = [
  {
    "symbol": "^NSEI",
    "name": "NIFTY 50",
    "sector": "Index",
    "exchange": "NSE"
  },
  {
    "symbol": "^NSEBANK",
    "name": "Bank NIFTY",
    "sector": "Index",
    "exchange": "NSE"
  },
  {
    "symbol": "^BSESN",
    "name": "SENSEX",
    "sector": "Index",
    "exchange": "NSE"
  },
  {
    "symbol": "NIFTY_FIN_SERVICE.NS",
    "name": "FINNIFTY",
    "sector": "Index",
    "exchange": "NSE"
  },
  {
    "symbol": "^NSEMDCP50",
    "name": "MIDCAP NIFTY",
    "sector": "Index",
    "exchange": "NSE"
  },
  {
    "symbol": "BSE-BANK.BO",
    "name": "BANKEX",
    "sector": "Index",
    "exchange": "BSE"
  },
  {
    "symbol": "HDFCBANK.NS",
    "name": "HDFC Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "ICICIBANK.NS",
    "name": "ICICI Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "SBIN.NS",
    "name": "State Bank of India",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "AXISBANK.NS",
    "name": "Axis Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "KOTAKBANK.NS",
    "name": "Kotak Mahindra Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "INDUSINDBK.NS",
    "name": "IndusInd Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "PNB.NS",
    "name": "Punjab National Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "BANKBARODA.NS",
    "name": "Bank of Baroda",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "CANBK.NS",
    "name": "Canara Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "UNIONBANK.NS",
    "name": "Union Bank of India",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "IOB.NS",
    "name": "Indian Overseas Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "INDIANB.NS",
    "name": "Indian Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "BANDHANBNK.NS",
    "name": "Bandhan Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "FEDERALBNK.NS",
    "name": "Federal Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "IDFCFIRSTB.NS",
    "name": "IDFC First Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "RBLBANK.NS",
    "name": "RBL Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "YESBANK.NS",
    "name": "Yes Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "AUBANK.NS",
    "name": "AU Small Finance Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "MAHABANK.NS",
    "name": "Bank of Maharashtra",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "CENTRALBK.NS",
    "name": "Central Bank of India",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "UCOBANK.NS",
    "name": "UCO Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "BANKINDIA.NS",
    "name": "Bank of India",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "PSB.NS",
    "name": "Punjab & Sind Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "J&KBANK.NS",
    "name": "J&K Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "KARURVYSYA.NS",
    "name": "Karur Vysya Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "SOUTHBANK.NS",
    "name": "South Indian Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "CUB.NS",
    "name": "City Union Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "TMB.NS",
    "name": "Tamilnad Mercantile Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "EQUITASBNK.NS",
    "name": "Equitas Small Finance Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "UJJIVANSFB.NS",
    "name": "Ujjivan Small Finance Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "BAJFINANCE.NS",
    "name": "Bajaj Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "BAJAJFINSV.NS",
    "name": "Bajaj Finserv",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "IRFC.NS",
    "name": "IRFC",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "CHOLAFIN.NS",
    "name": "Cholamandalam Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "MUTHOOTFIN.NS",
    "name": "Muthoot Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "MANAPPURAM.NS",
    "name": "Manappuram Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "SHRIRAMFIN.NS",
    "name": "Shriram Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "PEL.NS",
    "name": "Piramal Enterprises",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "LICHSGFIN.NS",
    "name": "LIC Housing Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "CANFINHOME.NS",
    "name": "Can Fin Homes",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "POONAWALLA.NS",
    "name": "Poonawalla Fincorp",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "IIFL.NS",
    "name": "IIFL Finance",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "M&MFIN.NS",
    "name": "M&M Financial Services",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "RECLTD.NS",
    "name": "REC Limited",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "PFC.NS",
    "name": "Power Finance Corporation",
    "sector": "Finance",
    "exchange": "NSE"
  },
  {
    "symbol": "SBILIFE.NS",
    "name": "SBI Life Insurance",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "HDFCLIFE.NS",
    "name": "HDFC Life Insurance",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "ICICIPRULI.NS",
    "name": "ICICI Prudential Life",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "LICI.NS",
    "name": "LIC of India",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "SBICARD.NS",
    "name": "SBI Cards",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "ICICIGI.NS",
    "name": "ICICI Lombard General",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "NIACL.NS",
    "name": "New India Assurance",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "STARHEALTH.NS",
    "name": "Star Health Insurance",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "GICRE.NS",
    "name": "GIC Re",
    "sector": "Insurance",
    "exchange": "NSE"
  },
  {
    "symbol": "TCS.NS",
    "name": "Tata Consultancy Services",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "INFY.NS",
    "name": "Infosys",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "HCLTECH.NS",
    "name": "HCL Technologies",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "WIPRO.NS",
    "name": "Wipro",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "TECHM.NS",
    "name": "Tech Mahindra",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "LTIM.NS",
    "name": "LTIMindtree",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "PERSISTENT.NS",
    "name": "Persistent Systems",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "COFORGE.NS",
    "name": "Coforge",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "MPHASIS.NS",
    "name": "Mphasis",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "LTTS.NS",
    "name": "L&T Technology Services",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "CYIENT.NS",
    "name": "Cyient",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "TATAELXSI.NS",
    "name": "Tata Elxsi",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "OFSS.NS",
    "name": "Oracle Financial Services",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "ZENSARTECH.NS",
    "name": "Zensar Technologies",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "ROUTE.NS",
    "name": "Route Mobile",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "HAPPSTMNDS.NS",
    "name": "Happiest Minds",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "ETERNAL.NS",
    "name": "Eternal (Zomato)",
    "sector": "Tech",
    "exchange": "NSE"
  },
  {
    "symbol": "PAYTM.NS",
    "name": "Paytm (One97)",
    "sector": "Fintech",
    "exchange": "NSE"
  },
  {
    "symbol": "POLICYBZR.NS",
    "name": "PB Fintech (PolicyBazaar)",
    "sector": "Fintech",
    "exchange": "NSE"
  },
  {
    "symbol": "NYKAA.NS",
    "name": "Nykaa (FSN E-Commerce)",
    "sector": "E-Commerce",
    "exchange": "NSE"
  },
  {
    "symbol": "DELHIVERY.NS",
    "name": "Delhivery",
    "sector": "Logistics",
    "exchange": "NSE"
  },
  {
    "symbol": "CARTRADE.NS",
    "name": "CarTrade Tech",
    "sector": "Tech",
    "exchange": "NSE"
  },
  {
    "symbol": "NAZARA.NS",
    "name": "Nazara Technologies",
    "sector": "Gaming",
    "exchange": "NSE"
  },
  {
    "symbol": "EASEMYTRIP.NS",
    "name": "Easy Trip Planners",
    "sector": "Travel",
    "exchange": "NSE"
  },
  {
    "symbol": "MAPMYINDIA.NS",
    "name": "MapMyIndia (CE Info)",
    "sector": "Tech",
    "exchange": "NSE"
  },
  {
    "symbol": "RATEGAIN.NS",
    "name": "RateGain Travel Tech",
    "sector": "Tech",
    "exchange": "NSE"
  },
  {
    "symbol": "RELIANCE.NS",
    "name": "Reliance Industries",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "ONGC.NS",
    "name": "ONGC",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "BPCL.NS",
    "name": "BPCL",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "IOC.NS",
    "name": "Indian Oil Corporation",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "HINDPETRO.NS",
    "name": "Hindustan Petroleum",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "GAIL.NS",
    "name": "GAIL India",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "OIL.NS",
    "name": "Oil India",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "PETRONET.NS",
    "name": "Petronet LNG",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "MGL.NS",
    "name": "Mahanagar Gas",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "IGL.NS",
    "name": "Indraprastha Gas",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "GUJGASLTD.NS",
    "name": "Gujarat Gas",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "ATGL.NS",
    "name": "Adani Total Gas",
    "sector": "Oil & Gas",
    "exchange": "NSE"
  },
  {
    "symbol": "NTPC.NS",
    "name": "NTPC Limited",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "POWERGRID.NS",
    "name": "Power Grid Corp",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "TATAPOWER.NS",
    "name": "Tata Power",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "ADANIGREEN.NS",
    "name": "Adani Green Energy",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "ADANIPOWER.NS",
    "name": "Adani Power",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "NHPC.NS",
    "name": "NHPC Limited",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "SJVN.NS",
    "name": "SJVN Limited",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "JSWENERGY.NS",
    "name": "JSW Energy",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "TORNTPOWER.NS",
    "name": "Torrent Power",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "CESC.NS",
    "name": "CESC Limited",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "SUZLON.NS",
    "name": "Suzlon Energy",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "IREDA.NS",
    "name": "IREDA",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "MARUTI.NS",
    "name": "Maruti Suzuki",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "TATAMOTORS.NS",
    "name": "Tata Motors",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "M&M.NS",
    "name": "Mahindra & Mahindra",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "BAJAJ-AUTO.NS",
    "name": "Bajaj Auto",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "HEROMOTOCO.NS",
    "name": "Hero MotoCorp",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "EICHERMOT.NS",
    "name": "Eicher Motors",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "ASHOKLEY.NS",
    "name": "Ashok Leyland",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "TVSMOTOR.NS",
    "name": "TVS Motor",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "MOTHERSON.NS",
    "name": "Samvardhana Motherson",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "BOSCHLTD.NS",
    "name": "Bosch",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "MRF.NS",
    "name": "MRF Limited",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "APOLLOTYRE.NS",
    "name": "Apollo Tyres",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "BALKRISIND.NS",
    "name": "Balkrishna Industries",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "BHARATFORG.NS",
    "name": "Bharat Forge",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "EXIDEIND.NS",
    "name": "Exide Industries",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "AMARARAJA.NS",
    "name": "Amara Raja Energy",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "SONACOMS.NS",
    "name": "Sona BLW Precision",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "TIINDIA.NS",
    "name": "Tube Investments",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "ESCORTS.NS",
    "name": "Escorts Kubota",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "OLECTRA.NS",
    "name": "Olectra Greentech",
    "sector": "EV",
    "exchange": "NSE"
  },
  {
    "symbol": "TATAELXSI.NS",
    "name": "Tata Elxsi",
    "sector": "Auto Tech",
    "exchange": "NSE"
  },
  {
    "symbol": "SUNPHARMA.NS",
    "name": "Sun Pharma",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "DRREDDY.NS",
    "name": "Dr. Reddy's Labs",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "CIPLA.NS",
    "name": "Cipla",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "DIVISLAB.NS",
    "name": "Divi's Labs",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "APOLLOHOSP.NS",
    "name": "Apollo Hospitals",
    "sector": "Healthcare",
    "exchange": "NSE"
  },
  {
    "symbol": "MAXHEALTH.NS",
    "name": "Max Healthcare",
    "sector": "Healthcare",
    "exchange": "NSE"
  },
  {
    "symbol": "FORTIS.NS",
    "name": "Fortis Healthcare",
    "sector": "Healthcare",
    "exchange": "NSE"
  },
  {
    "symbol": "LUPIN.NS",
    "name": "Lupin",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "AUROPHARMA.NS",
    "name": "Aurobindo Pharma",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "TORNTPHARM.NS",
    "name": "Torrent Pharma",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "ZYDUSLIFE.NS",
    "name": "Zydus Lifesciences",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "BIOCON.NS",
    "name": "Biocon",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "ALKEM.NS",
    "name": "Alkem Laboratories",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "GLENMARK.NS",
    "name": "Glenmark Pharma",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "IPCALAB.NS",
    "name": "IPCA Laboratories",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "ABBOTINDIA.NS",
    "name": "Abbott India",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "LAURUSLABS.NS",
    "name": "Laurus Labs",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "NATCOPHARMA.NS",
    "name": "Natco Pharma",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "GRANULES.NS",
    "name": "Granules India",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "ASTRAZEN.NS",
    "name": "AstraZeneca India",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "PFIZER.NS",
    "name": "Pfizer India",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "SANOFI.NS",
    "name": "Sanofi India",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "METROPOLIS.NS",
    "name": "Metropolis Healthcare",
    "sector": "Diagnostics",
    "exchange": "NSE"
  },
  {
    "symbol": "LALPATHLAB.NS",
    "name": "Dr Lal PathLabs",
    "sector": "Diagnostics",
    "exchange": "NSE"
  },
  {
    "symbol": "HINDUNILVR.NS",
    "name": "Hindustan Unilever",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "ITC.NS",
    "name": "ITC Limited",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "NESTLEIND.NS",
    "name": "Nestle India",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "TATACONSUM.NS",
    "name": "Tata Consumer",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "BRITANNIA.NS",
    "name": "Britannia Industries",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "DABUR.NS",
    "name": "Dabur India",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "MARICO.NS",
    "name": "Marico",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "GODREJCP.NS",
    "name": "Godrej Consumer Products",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "COLPAL.NS",
    "name": "Colgate-Palmolive India",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "PGHH.NS",
    "name": "P&G Hygiene",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "EMAMILTD.NS",
    "name": "Emami",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "VBL.NS",
    "name": "Varun Beverages",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "UNITDSPR.NS",
    "name": "United Spirits",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "UBL.NS",
    "name": "United Breweries",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "RADICO.NS",
    "name": "Radico Khaitan",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "BIKAJI.NS",
    "name": "Bikaji Foods",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "PATANJALI.NS",
    "name": "Patanjali Foods",
    "sector": "FMCG",
    "exchange": "NSE"
  },
  {
    "symbol": "TATASTEEL.NS",
    "name": "Tata Steel",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "JSWSTEEL.NS",
    "name": "JSW Steel",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "HINDALCO.NS",
    "name": "Hindalco",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "COALINDIA.NS",
    "name": "Coal India",
    "sector": "Mining",
    "exchange": "NSE"
  },
  {
    "symbol": "VEDL.NS",
    "name": "Vedanta Limited",
    "sector": "Mining",
    "exchange": "NSE"
  },
  {
    "symbol": "NMDC.NS",
    "name": "NMDC",
    "sector": "Mining",
    "exchange": "NSE"
  },
  {
    "symbol": "SAIL.NS",
    "name": "Steel Authority of India",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "NATIONALUM.NS",
    "name": "National Aluminium",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "JINDALSTEL.NS",
    "name": "Jindal Steel & Power",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "HINDZINC.NS",
    "name": "Hindustan Zinc",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "MOIL.NS",
    "name": "MOIL Limited",
    "sector": "Mining",
    "exchange": "NSE"
  },
  {
    "symbol": "RATNAMANI.NS",
    "name": "Ratnamani Metals",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "WELCORP.NS",
    "name": "Welspun Corp",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "APLAPOLLO.NS",
    "name": "APL Apollo Tubes",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "LT.NS",
    "name": "Larsen & Toubro",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "ADANIENT.NS",
    "name": "Adani Enterprises",
    "sector": "Conglomerate",
    "exchange": "NSE"
  },
  {
    "symbol": "ADANIPORTS.NS",
    "name": "Adani Ports",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "ULTRACEMCO.NS",
    "name": "UltraTech Cement",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "GRASIM.NS",
    "name": "Grasim Industries",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "SHREECEM.NS",
    "name": "Shree Cement",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "AMBUJACEM.NS",
    "name": "Ambuja Cements",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "ACC.NS",
    "name": "ACC Limited",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "RAMCOCEM.NS",
    "name": "Ramco Cements",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "DALMIASUGAR.NS",
    "name": "Dalmia Bharat Sugar",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "JKCEMENT.NS",
    "name": "JK Cement",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "NUVOCO.NS",
    "name": "Nuvoco Vistas",
    "sector": "Cement",
    "exchange": "NSE"
  },
  {
    "symbol": "BIRLASOFT.NS",
    "name": "Birlasoft",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "NBCC.NS",
    "name": "NBCC India",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "IRB.NS",
    "name": "IRB Infrastructure",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "NCC.NS",
    "name": "NCC Limited",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "KNR.NS",
    "name": "KNR Constructions",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "RVNL.NS",
    "name": "RVNL",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "BHARTIARTL.NS",
    "name": "Bharti Airtel",
    "sector": "Telecom",
    "exchange": "NSE"
  },
  {
    "symbol": "IDEA.NS",
    "name": "Vodafone Idea",
    "sector": "Telecom",
    "exchange": "NSE"
  },
  {
    "symbol": "TTML.NS",
    "name": "Tata Teleservices",
    "sector": "Telecom",
    "exchange": "NSE"
  },
  {
    "symbol": "INDUSTOWER.NS",
    "name": "Indus Towers",
    "sector": "Telecom",
    "exchange": "NSE"
  },
  {
    "symbol": "BHARTIHEXA.NS",
    "name": "Bharti Hexacom",
    "sector": "Telecom",
    "exchange": "NSE"
  },
  {
    "symbol": "TITAN.NS",
    "name": "Titan Company",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "ASIANPAINT.NS",
    "name": "Asian Paints",
    "sector": "Paints",
    "exchange": "NSE"
  },
  {
    "symbol": "BERGEPAINT.NS",
    "name": "Berger Paints",
    "sector": "Paints",
    "exchange": "NSE"
  },
  {
    "symbol": "PIDILITIND.NS",
    "name": "Pidilite Industries",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "HAVELLS.NS",
    "name": "Havells India",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "VOLTAS.NS",
    "name": "Voltas",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "WHIRLPOOL.NS",
    "name": "Whirlpool India",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "BLUESTARCO.NS",
    "name": "Blue Star",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "CROMPTON.NS",
    "name": "Crompton Greaves CE",
    "sector": "Consumer",
    "exchange": "NSE"
  },
  {
    "symbol": "BATAINDIA.NS",
    "name": "Bata India",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "TRENT.NS",
    "name": "Trent (Westside/Zudio)",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "DMART.NS",
    "name": "Avenue Supermarts (DMart)",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "JUBLFOOD.NS",
    "name": "Jubilant FoodWorks",
    "sector": "QSR",
    "exchange": "NSE"
  },
  {
    "symbol": "PAGEIND.NS",
    "name": "Page Industries",
    "sector": "Textiles",
    "exchange": "NSE"
  },
  {
    "symbol": "RELAXO.NS",
    "name": "Relaxo Footwears",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "RAJESHEXPO.NS",
    "name": "Rajesh Exports",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "KALYANKJIL.NS",
    "name": "Kalyan Jewellers",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "SHOPERSTOP.NS",
    "name": "Shoppers Stop",
    "sector": "Retail",
    "exchange": "NSE"
  },
  {
    "symbol": "DEVYANI.NS",
    "name": "Devyani International",
    "sector": "QSR",
    "exchange": "NSE"
  },
  {
    "symbol": "SAPPHIRE.NS",
    "name": "Sapphire Foods",
    "sector": "QSR",
    "exchange": "NSE"
  },
  {
    "symbol": "PIIND.NS",
    "name": "PI Industries",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "SRF.NS",
    "name": "SRF Limited",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "ATUL.NS",
    "name": "Atul Limited",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "DEEPAKNTR.NS",
    "name": "Deepak Nitrite",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "CLEAN.NS",
    "name": "Clean Science & Tech",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "FLUOROCHEM.NS",
    "name": "Gujarat Fluorochemicals",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "COROMANDEL.NS",
    "name": "Coromandel International",
    "sector": "Fertilizer",
    "exchange": "NSE"
  },
  {
    "symbol": "CHAMBAL.NS",
    "name": "Chambal Fertilizers",
    "sector": "Fertilizer",
    "exchange": "NSE"
  },
  {
    "symbol": "GNFC.NS",
    "name": "GNFC",
    "sector": "Fertilizer",
    "exchange": "NSE"
  },
  {
    "symbol": "UPL.NS",
    "name": "UPL Limited",
    "sector": "Agro Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "SUMICHEM.NS",
    "name": "Sumitomo Chemical India",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "TATACHEMICALS.NS",
    "name": "Tata Chemicals",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "NAVINFLUOR.NS",
    "name": "Navin Fluorine",
    "sector": "Chemicals",
    "exchange": "NSE"
  },
  {
    "symbol": "HAL.NS",
    "name": "Hindustan Aeronautics",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "BEL.NS",
    "name": "Bharat Electronics",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "BHARATDYN.NS",
    "name": "Bharat Dynamics",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "SOLARINDS.NS",
    "name": "Solar Industries",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "BDL.NS",
    "name": "Bharat Dynamics Ltd",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "COCHINSHIP.NS",
    "name": "Cochin Shipyard",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "GRSE.NS",
    "name": "Garden Reach Shipbuilders",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "MAZAGON.NS",
    "name": "Mazagon Dock Shipbuilders",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "DATAPATTNS.NS",
    "name": "Data Patterns",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "PARAS.NS",
    "name": "Paras Defence",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "IRCTC.NS",
    "name": "IRCTC",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "RVNL.NS",
    "name": "Rail Vikas Nigam",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "IRCON.NS",
    "name": "Ircon International",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "RITES.NS",
    "name": "RITES Limited",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "RAILTEL.NS",
    "name": "RailTel Corporation",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "TITAGARH.NS",
    "name": "Titagarh Rail Systems",
    "sector": "Railways",
    "exchange": "NSE"
  },
  {
    "symbol": "CONCOR.NS",
    "name": "Container Corp",
    "sector": "Logistics",
    "exchange": "NSE"
  },
  {
    "symbol": "VRL.NS",
    "name": "VRL Logistics",
    "sector": "Logistics",
    "exchange": "NSE"
  },
  {
    "symbol": "BLUEDART.NS",
    "name": "Blue Dart Express",
    "sector": "Logistics",
    "exchange": "NSE"
  },
  {
    "symbol": "TCI.NS",
    "name": "Transport Corp of India",
    "sector": "Logistics",
    "exchange": "NSE"
  },
  {
    "symbol": "DLF.NS",
    "name": "DLF Limited",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "GODREJPROP.NS",
    "name": "Godrej Properties",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "OBEROIRLTY.NS",
    "name": "Oberoi Realty",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "PHOENIXLTD.NS",
    "name": "Phoenix Mills",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "PRESTIGE.NS",
    "name": "Prestige Estates",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "BRIGADE.NS",
    "name": "Brigade Enterprises",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "LODHA.NS",
    "name": "Macrotech Developers (Lodha)",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "SOBHA.NS",
    "name": "Sobha Limited",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "SUNTECK.NS",
    "name": "Sunteck Realty",
    "sector": "Real Estate",
    "exchange": "NSE"
  },
  {
    "symbol": "PVRINOX.NS",
    "name": "PVR INOX",
    "sector": "Entertainment",
    "exchange": "NSE"
  },
  {
    "symbol": "SUNTV.NS",
    "name": "Sun TV Network",
    "sector": "Media",
    "exchange": "NSE"
  },
  {
    "symbol": "ZEEL.NS",
    "name": "Zee Entertainment",
    "sector": "Media",
    "exchange": "NSE"
  },
  {
    "symbol": "NETWORK18.NS",
    "name": "Network18 Media",
    "sector": "Media",
    "exchange": "NSE"
  },
  {
    "symbol": "TV18BRDCST.NS",
    "name": "TV18 Broadcast",
    "sector": "Media",
    "exchange": "NSE"
  },
  {
    "symbol": "SAREGAMA.NS",
    "name": "Saregama India",
    "sector": "Entertainment",
    "exchange": "NSE"
  },
  {
    "symbol": "TIPS.NS",
    "name": "Tips Industries",
    "sector": "Entertainment",
    "exchange": "NSE"
  },
  {
    "symbol": "SIEMENS.NS",
    "name": "Siemens",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "ABB.NS",
    "name": "ABB India",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "BHEL.NS",
    "name": "BHEL",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "CUMMINSIND.NS",
    "name": "Cummins India",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "THERMAX.NS",
    "name": "Thermax",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "HONAUT.NS",
    "name": "Honeywell Automation",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "KAYNES.NS",
    "name": "Kaynes Technology",
    "sector": "Electronics",
    "exchange": "NSE"
  },
  {
    "symbol": "DIXON.NS",
    "name": "Dixon Technologies",
    "sector": "Electronics",
    "exchange": "NSE"
  },
  {
    "symbol": "POLYCAB.NS",
    "name": "Polycab India",
    "sector": "Cables",
    "exchange": "NSE"
  },
  {
    "symbol": "KEI.NS",
    "name": "KEI Industries",
    "sector": "Cables",
    "exchange": "NSE"
  },
  {
    "symbol": "AFFLE.NS",
    "name": "Affle India",
    "sector": "AdTech",
    "exchange": "NSE"
  },
  {
    "symbol": "INTELLECT.NS",
    "name": "Intellect Design Arena",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "ELGIEQUIP.NS",
    "name": "Elgi Equipments",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "GRINDWELL.NS",
    "name": "Grindwell Norton",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "CGPOWER.NS",
    "name": "CG Power & Industrial",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "TRIVENI.NS",
    "name": "Triveni Turbine",
    "sector": "Capital Goods",
    "exchange": "NSE"
  },
  {
    "symbol": "BLS.NS",
    "name": "BLS International",
    "sector": "Services",
    "exchange": "NSE"
  },
  {
    "symbol": "HUDCO.NS",
    "name": "HUDCO",
    "sector": "PSU",
    "exchange": "NSE"
  },
  {
    "symbol": "NLCINDIA.NS",
    "name": "NLC India",
    "sector": "PSU",
    "exchange": "NSE"
  },
  {
    "symbol": "ENGINERSIN.NS",
    "name": "Engineers India",
    "sector": "PSU",
    "exchange": "NSE"
  },
  {
    "symbol": "BEML.NS",
    "name": "BEML",
    "sector": "PSU",
    "exchange": "NSE"
  },
  {
    "symbol": "HFCL.NS",
    "name": "HFCL",
    "sector": "Telecom Equipment",
    "exchange": "NSE"
  },
  {
    "symbol": "ITI.NS",
    "name": "ITI Limited",
    "sector": "Telecom Equipment",
    "exchange": "NSE"
  },
  {
    "symbol": "NHPC.NS",
    "name": "NHPC",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "MMTC.NS",
    "name": "MMTC",
    "sector": "Trading",
    "exchange": "NSE"
  },
  {
    "symbol": "NMDC.NS",
    "name": "NMDC Steel",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "RAYMOND.NS",
    "name": "Raymond",
    "sector": "Textiles",
    "exchange": "NSE"
  },
  {
    "symbol": "ARVIND.NS",
    "name": "Arvind Limited",
    "sector": "Textiles",
    "exchange": "NSE"
  },
  {
    "symbol": "VEDANTFASH.NS",
    "name": "Vedant Fashions (Manyavar)",
    "sector": "Textiles",
    "exchange": "NSE"
  },
  {
    "symbol": "CAMPUS.NS",
    "name": "Campus Activewear",
    "sector": "Footwear",
    "exchange": "NSE"
  },
  {
    "symbol": "GOCOLORS.NS",
    "name": "Go Fashion",
    "sector": "Textiles",
    "exchange": "NSE"
  },
  {
    "symbol": "INDIGO.NS",
    "name": "InterGlobe Aviation (IndiGo)",
    "sector": "Aviation",
    "exchange": "NSE"
  },
  {
    "symbol": "SPICEJET.NS",
    "name": "SpiceJet",
    "sector": "Aviation",
    "exchange": "NSE"
  },
  {
    "symbol": "SJVN.NS",
    "name": "SJVN",
    "sector": "Power",
    "exchange": "NSE"
  },
  {
    "symbol": "SAIL.NS",
    "name": "SAIL",
    "sector": "Metal",
    "exchange": "NSE"
  },
  {
    "symbol": "MCDOWELL-N.NS",
    "name": "United Spirits (Diageo)",
    "sector": "Alcohol",
    "exchange": "NSE"
  },
  {
    "symbol": "MAZDOCK.NS",
    "name": "Mazagon Dock",
    "sector": "Defence",
    "exchange": "NSE"
  },
  {
    "symbol": "CAMS.NS",
    "name": "CAMS",
    "sector": "Financial Services",
    "exchange": "NSE"
  },
  {
    "symbol": "CDSL.NS",
    "name": "CDSL",
    "sector": "Financial Services",
    "exchange": "NSE"
  },
  {
    "symbol": "MCX.NS",
    "name": "MCX",
    "sector": "Exchange",
    "exchange": "NSE"
  },
  {
    "symbol": "BSE.NS",
    "name": "BSE Limited",
    "sector": "Exchange",
    "exchange": "NSE"
  },
  {
    "symbol": "NAUKRI.NS",
    "name": "Info Edge (Naukri)",
    "sector": "Internet",
    "exchange": "NSE"
  },
  {
    "symbol": "JUSTDIAL.NS",
    "name": "Just Dial",
    "sector": "Internet",
    "exchange": "NSE"
  },
  {
    "symbol": "TANLA.NS",
    "name": "Tanla Platforms",
    "sector": "CPaaS",
    "exchange": "NSE"
  },
  {
    "symbol": "LATENTVIEW.NS",
    "name": "Latent View Analytics",
    "sector": "Analytics",
    "exchange": "NSE"
  },
  {
    "symbol": "ANGELONE.NS",
    "name": "Angel One",
    "sector": "Broking",
    "exchange": "NSE"
  },
  {
    "symbol": "MOTILALOFS.NS",
    "name": "Motilal Oswal",
    "sector": "Broking",
    "exchange": "NSE"
  },
  {
    "symbol": "KPITTECH.NS",
    "name": "KPIT Technologies",
    "sector": "Auto IT",
    "exchange": "NSE"
  },
  {
    "symbol": "SYNGENE.NS",
    "name": "Syngene International",
    "sector": "Biotech",
    "exchange": "NSE"
  },
  {
    "symbol": "JBCHEPHARM.NS",
    "name": "JB Chemicals",
    "sector": "Pharma",
    "exchange": "NSE"
  },
  {
    "symbol": "ZFCVINDIA.NS",
    "name": "ZF Commercial Vehicles",
    "sector": "Auto",
    "exchange": "NSE"
  },
  {
    "symbol": "SONATSOFTW.NS",
    "name": "Sonata Software",
    "sector": "IT",
    "exchange": "NSE"
  },
  {
    "symbol": "IDBI.NS",
    "name": "IDBI Bank",
    "sector": "Banking",
    "exchange": "NSE"
  },
  {
    "symbol": "FACT.NS",
    "name": "FACT",
    "sector": "Fertilizer",
    "exchange": "NSE"
  },
  {
    "symbol": "HINDCOPPER.NS",
    "name": "Hindustan Copper",
    "sector": "Mining",
    "exchange": "NSE"
  },
  {
    "symbol": "JSWINFRA.NS",
    "name": "JSW Infrastructure",
    "sector": "Infrastructure",
    "exchange": "NSE"
  },
  {
    "symbol": "JIOFIN.NS",
    "name": "Jio Financial Services",
    "sector": "Finance",
    "exchange": "NSE"
  }
];

export const MARKET_INDICES = [
  { symbol: '^NSEI', name: 'NIFTY 50', sector: 'Index' },
  { symbol: '^NSEBANK', name: 'Bank NIFTY', sector: 'Index' },
  { symbol: '^BSESN', name: 'SENSEX', sector: 'Index' },
  { symbol: 'NIFTY_FIN_SERVICE.NS', name: 'FINNIFTY', sector: 'Index' },
  { symbol: '^NSEMDCP50', name: 'MIDCAP NIFTY', sector: 'Index' },
  { symbol: 'BSE-BANK.BO', name: 'BANKEX', sector: 'Index' }
];

export const SECTORS: string[] = [
  "AdTech",
  "Agro Chemicals",
  "Alcohol",
  "Analytics",
  "Auto",
  "Auto IT",
  "Auto Tech",
  "Aviation",
  "Banking",
  "Biotech",
  "Broking",
  "CPaaS",
  "Cables",
  "Capital Goods",
  "Cement",
  "Chemicals",
  "Conglomerate",
  "Consumer",
  "Defence",
  "Diagnostics",
  "E-Commerce",
  "EV",
  "Electronics",
  "Entertainment",
  "Exchange",
  "FMCG",
  "Fertilizer",
  "Finance",
  "Financial Services",
  "Fintech",
  "Footwear",
  "Gaming",
  "Healthcare",
  "IT",
  "Infrastructure",
  "Insurance",
  "Internet",
  "Logistics",
  "Media",
  "Metal",
  "Mining",
  "Oil & Gas",
  "PSU",
  "Paints",
  "Pharma",
  "Power",
  "QSR",
  "Railways",
  "Real Estate",
  "Retail",
  "Services",
  "Tech",
  "Telecom",
  "Telecom Equipment",
  "Textiles",
  "Trading",
  "Travel"
];
