// scrape.mjs
import { writeFileSync, mkdirSync } from "node:fs";

// bronnen.mjs
var instellingen = {
  minWachttijdMs: 2500,
  // minimale pauze tussen twee verzoeken aan dezelfde site
  minBronIntervalSec: 50,
  // een bron niet vaker dan dit bezoeken
  gelijktijdig: 24,
  // aantal bronnen dat tegelijk wordt opgehaald
  vertragingGratisMin: 0,
  // testfase: meldingen direct. Zet op 30 voor het gratis plan.
  bewaarDagen: 14,
  // woningen die zo lang niet meer gezien zijn, vervallen
  maxWoningen: 2e4
};
var b = (naam, start, extra = {}) => ({ naam, start, actief: true, ...extra });
var bronnen_default = [
  // Landelijk
  { naam: "vb&t Verhuurmakelaars", urls: ["https://vbtverhuurmakelaars.nl/woningen"], actief: true },
  { naam: "HouseHunting", urls: ["https://househunting.nl/woningaanbod/"], actief: true },
  { naam: "Vastgoed Nederland", urls: ["https://aanbod.vastgoednederland.nl/huurwoningen"], actief: true },
  b("Interhouse", "https://interhouse.nl/"),
  b("123Wonen", "https://www.123wonen.nl/"),
  { naam: "Rotsvast", urls: ["https://www.rotsvast.nl/wonen/"], actief: true },
  b("NederWoon", "https://www.nederwoon.nl/"),
  b("Ik wil huren (MVGM)", "https://ikwilhuren.nu/"),
  { naam: "Van der Linden", urls: ["https://www.vanderlinden.nl/woning-huren/"], actief: true },
  b("Wonen bij Bouwinvest", "https://www.wonenbijbouwinvest.nl/"),
  b("Huurgarant", "https://www.huurgarant.com/"),
  b("Woonzeker", "https://www.woonzeker.com/"),
  { naam: "Hausing", urls: ["https://hausing.com/for-rent"], stad: "Amsterdam", actief: true },
  { naam: "NMG Wonen", urls: ["https://nmgwonen.nl/huur/"], actief: true },
  b("Maxx", "https://www.maxxhuren.nl/"),
  // Amsterdam en omgeving
  { naam: "Amsterdam Wonen", urls: ["https://www.amsterdamwonen.nl/aanbod"], actief: true },
  b("365 Real Estate", "https://www.365realestate.nl/"),
  b("Perfect Rent", "https://www.perfectrent.nl/"),
  b("Expat Rentals", "https://www.expatrentals.eu/"),
  // Rotterdam en omgeving
  b("Ooms", "https://ooms.com/"),
  b("365 Makelaardij", "https://365makelaardij.nl/"),
  b("Rental Rotterdam", "https://www.rentalrotterdam.nl/", { stad: "Rotterdam" }),
  b("Rotterdam Apartments", "https://www.rotterdamapartments.com/", { stad: "Rotterdam" }),
  b("VERRA Makelaars", "https://www.verra.nl/"),
  b("Kolpa van der Hoek", "https://www.kolpavanderhoek.nl/"),
  b("Verhuurtbeter", "https://www.verhuurtbeter.nl/"),
  b("Tweelwonen", "https://www.tweelwonen.nl/"),
  { naam: "Staffhousing", urls: ["https://staffhousing.com/woningen"], actief: true },
  // Den Haag en Leiden
  b("Mevrouw de Verhuurmakelaar", "https://www.mevrouwdeverhuurmakelaar.nl/"),
  b("Hooghlanden", "https://www.hooghlanden.nl/"),
  b("De Verhuurmakelaar", "https://www.deverhuurmakelaar.nl/"),
  // Utrecht
  b("Trust Vastgoedbeheer", "https://www.trustvastgoedbeheer.nl/"),
  { naam: "Covers Wonen", urls: ["https://coverswonen.nl/aanbod/huur"], actief: true },
  b("Your-House", "https://www.your-house.nl/"),
  // Brabant en Limburg
  b("Friendly Housing", "https://www.friendlyhousing.nl/"),
  b("Lightcity Housing", "https://www.lightcityhousing.nl/", { stad: "Eindhoven" }),
  b("ViaDaan", "https://www.viadaan.nl/"),
  // Noord en oost
  b("Gruno Verhuur", "https://www.grunoverhuur.nl/", { stad: "Groningen" }),
  b("Woldring Verhuur", "https://www.woldringverhuur.nl/", { stad: "Groningen" }),
  b("Solide Verhuur", "https://www.solideverhuur.nl/", { stad: "Groningen" }),
  b("Ben-S", "https://www.ben-s.nl/"),
  { naam: "Van der Meulen Makelaars", urls: ["https://www.vandermeulenmakelaars.nl/huurwoningen/"], actief: true },
  b("Groningse Panden", "https://www.groningsepanden.nl/", { stad: "Groningen" }),
  b("Pandomo", "https://www.pandomo.nl/", { stad: "Groningen" }),
  b("Schep Vastgoedmanagers", "https://www.schepvastgoedmanagers.nl/"),
  // Toegevoegd december 2026: extra kandidaten, de scraper zoekt zelf de aanbodpagina
  b("Keij & Stefels", "https://www.keijstefels.nl/", { stad: "Amsterdam" }),
  b("Perfect Housing", "https://www.perfecthousing.com/"),
  b("Dutch Housing Centre", "https://www.dutchhousing.nl/"),
  b("Expat Housing Network", "https://www.expathousing.com/"),
  b("JLG Real Estate", "https://www.jlgrealestate.com/"),
  b("Hoekstra en van Eck", "https://www.hoekstraenvaneck.nl/"),
  b("Ram\xF3n Mossel", "https://www.ramonmossel.nl/"),
  b("Broersma Wonen", "https://www.broersma.nl/"),
  b("Peter Bruin", "https://www.peterbruin.nl/"),
  b("Rappange", "https://www.rappange.com/"),
  b("Amstel Housing", "https://www.amstelhousing.nl/", { stad: "Amsterdam" }),
  b("HB Housing", "https://www.hbhousing.nl/"),
  b("Amsterdam Housing", "https://www.amsterdamhousing.com/", { stad: "Amsterdam" }),
  b("27 Huis", "https://www.27huis.nl/"),
  b("Brockhoff", "https://www.brockhoff.nl/"),
  b("Lankhuijzen", "https://www.lankhuijzen.nl/"),
  b("Atta Makelaars", "https://www.atta.nl/"),
  b("Riva Rentals", "https://www.rivarentals.nl/"),
  b("Burgdorffer", "https://www.burgdorffer.nl/"),
  b("Estata", "https://www.estata.nl/"),
  b("Frisia Makelaars", "https://www.frisiamakelaars.nl/"),
  b("Haagen & Partners", "https://www.haagenpartners.nl/"),
  b("Welp Makelaardij", "https://www.welpmakelaardij.nl/"),
  b("Beumer", "https://www.beumer.nl/"),
  b("Lauteslager", "https://www.lauteslager.nl/"),
  b("Punt Makelaars", "https://www.puntmakelaars.nl/"),
  b("Domvast", "https://www.domvast.nl/"),
  b("Brecheisen", "https://www.brecheisen.nl/"),
  b("Stoit Groep", "https://www.stoit.nl/"),
  b("Goeth Vastgoed", "https://www.goethvastgoed.nl/"),
  b("De Huissleutel", "https://www.dehuissleutel.nl/"),
  b("Nova Vastgoed", "https://www.novavastgoed.com/", { stad: "Groningen" }),
  b("Bulten Vastgoed", "https://www.bultenvastgoed.nl/", { stad: "Groningen" }),
  b("Hans Janssen", "https://www.hansjanssen.nl/"),
  b("Maastricht Housing", "https://www.maastrichthousing.com/", { stad: "Maastricht" }),
  b("Makelaardij Hoekstra", "https://www.makelaardijhoekstra.nl/"),
  b("Altijd Wonen", "https://www.altijdwonen.nl/"),
  b("Wonam", "https://www.wonam.nl/"),
  b("Newomij", "https://www.newomij.nl/"),
  b("Hoen Vastgoed", "https://www.hoenvastgoed.nl/"),
  b("Amvest", "https://www.amvest.nl/"),
  b("Livable", "https://www.livable.nl/"),
  b("Wolf Huisvestingsgroep", "https://www.wolfhuisvestingsgroep.nl/"),
  b("Change=", "https://www.change-is.com/"),
  b("Stadgenoot vrije sector", "https://www.stadgenoot.nl/"),
  b("Thoma Post", "https://www.thomapost.nl/"),
  b("Smit & Heinen", "https://www.smitenheinen.nl/"),
  b("Eefje Voogd", "https://www.eefjevoogd.nl/"),
  b("Leiden Housing", "https://www.leidenhousing.nl/", { stad: "Leiden" }),
  b("Rotterdam Rental Service", "https://www.rotterdamrentalservice.nl/", { stad: "Rotterdam" }),
  // Toegevoegd 21 december 2026: namen uit zoekresultaten, adres afgeleid van de naam; de scraper zoekt zelf de aanbodpagina
  b("Unlimited Housing", "https://www.unlimitedhousing.nl/", { stad: "Amsterdam" }),
  b("Rental Housing", "https://www.rentalhousing.nl/", { stad: "Amsterdam" }),
  b("Housing Agency", "https://www.housingagency.nl/", { stad: "Amsterdam" }),
  b("ADD Makelaardij", "https://www.addmakelaardij.nl/"),
  b("Homecrew", "https://www.homecrew.nl/"),
  b("Inter Immo", "https://www.interimmo.nl/", { stad: "Amsterdam" }),
  b("Koops Makelaardij", "https://www.koopsmakelaardij.nl/"),
  b("Van Huis Uit Makelaars", "https://www.vanhuisuit.nl/"),
  b("Zen Home Rentals", "https://www.zenhomerentals.nl/", { stad: "Amsterdam" }),
  b("Het Stadshuis", "https://www.hetstadshuis.nl/"),
  b("Huurwoning in Rotterdam", "https://www.huurwoninginrotterdam.nl/", { stad: "Rotterdam" }),
  b("Ben Housing", "https://www.benhousing.nl/", { stad: "Rotterdam" }),
  b("Rotterdamse Verhuurmakelaar", "https://www.rotterdamseverhuurmakelaar.nl/", { stad: "Rotterdam" }),
  b("Sebald Vastgoed", "https://www.sebald.nl/", { stad: "Rotterdam" }),
  b("Dop & Dop", "https://www.dopendop.nl/", { stad: "Rotterdam" }),
  b("De Haagsche Makelaar", "https://www.dehaagschemakelaar.nl/", { stad: "Den Haag" }),
  b("The Hague Real Estate Services", "https://www.thres.nl/", { stad: "Den Haag" }),
  b("Paul F. de Haas", "https://www.pauldehaas.nl/"),
  b("Home Sweet Home Den Haag", "https://www.homesweethome.nl/", { stad: "Den Haag" }),
  b("B&S Rental Service", "https://www.bsrentalservice.nl/", { stad: "Utrecht" }),
  b("Melvin de Makelaar", "https://www.melvindemakelaar.nl/", { stad: "Utrecht" }),
  b("Ros Verhuurmakelaar", "https://www.rosverhuurmakelaar.nl/"),
  b("Quup Vastgoed", "https://www.quup.nl/"),
  b("Valkenet Vastgoed", "https://www.valkenetvastgoed.nl/"),
  b("Spot Makelaardij", "https://www.spotmakelaardij.nl/", { stad: "Utrecht" }),
  b("Rocca Beheer", "https://www.roccabeheer.nl/", { stad: "Utrecht" }),
  b("Bridges Real Estate", "https://www.bridgesrealestate.nl/", { stad: "Utrecht" }),
  b("RAB Housing", "https://www.rabhousing.nl/"),
  b("Otten en Stok", "https://www.ottenenstok.nl/", { stad: "Utrecht" }),
  b("Matton Residence", "https://www.mattonresidence.nl/"),
  b("Woonruimte-Utrecht", "https://www.woonruimte-utrecht.nl/", { stad: "Utrecht" }),
  b("VGW Housing", "https://www.vgwhousing.nl/", { stad: "Utrecht" }),
  b("ITS Housing", "https://www.itshousing.nl/", { stad: "Utrecht" }),
  b("Makelaardij Stek", "https://www.makelaardijstek.nl/", { stad: "Utrecht" }),
  b("Novem Vastgoed", "https://www.novemvastgoed.nl/", { stad: "Utrecht" }),
  b("Living in Holland", "https://www.livinginholland.nl/"),
  b("Find a House", "https://www.findahouse.nl/"),
  b("Wonen-013", "https://www.wonen-013.nl/", { stad: "Tilburg" }),
  b("Van der Weegen Vastgoedmanagement", "https://www.vanderweegen.nl/", { stad: "Tilburg" }),
  b("Huizenbalie", "https://www.huizenbalie.nl/"),
  b("De Huisadviseur", "https://www.dehuisadviseur.nl/"),
  b("Expat Brabant", "https://www.expatbrabant.nl/"),
  b("Zeker Wonen Verhuur", "https://www.zekerwonenverhuur.nl/", { stad: "Breda" }),
  b("Tenant Huurwoningen", "https://www.tenant.nl/", { stad: "Eindhoven" }),
  b("1huis Makelaars", "https://www.1huis.nl/"),
  b("Verhome Vastgoed", "https://www.verhome.nl/"),
  b("Campolis Beheer", "https://www.campolis.nl/", { stad: "Arnhem" }),
  b("Immo-Rent", "https://www.immo-rent.nl/", { stad: "Arnhem" }),
  b("Stegehuizen", "https://www.stegehuizen.nl/", { stad: "Arnhem" }),
  b("Blinq Makelaars", "https://www.blinqmakelaars.nl/"),
  b("SOOF Verhuurmakelaar", "https://www.soofverhuurmakelaar.nl/"),
  b("Fix Vastgoed", "https://www.fixvastgoed.nl/", { stad: "Nijmegen" }),
  b("BP Homeleasing", "https://www.bphomeleasing.nl/"),
  b("Lokaal Vastgoedbeheer", "https://www.lokaalvastgoedbeheer.nl/"),
  b("UVM Arnhem", "https://www.uvm.nl/", { stad: "Arnhem" }),
  b("Finke Makelaars", "https://www.finkemakelaars.nl/", { stad: "Leiden" }),
  b("Stay Vastgoed", "https://www.stayvastgoed.nl/", { stad: "Leiden" }),
  b("De Raad Makelaars", "https://www.deraadmakelaars.nl/"),
  b("KamerRaad", "https://www.kamerraad.nl/", { stad: "Leiden" }),
  b("Sjaardema Vastgoed", "https://www.sjaardemavastgoed.nl/", { stad: "Leiden" }),
  b("Living Today", "https://www.livingtoday.nl/", { stad: "Leiden" }),
  b("Goedhart Makelaars", "https://www.goedhart.nl/", { stad: "Leiden" }),
  b("CN Makelaar", "https://www.cnmakelaar.nl/", { stad: "Leiden" }),
  b("Haarlem Real Estate", "https://www.haarlemrealestate.nl/", { stad: "Haarlem" }),
  b("Wolf Rentals", "https://www.wolfrentals.nl/", { stad: "Haarlem" }),
  b("Centraal Makelaardij", "https://www.centraalmakelaardij.nl/", { stad: "Haarlem" }),
  b("Lighthouse Property Services", "https://www.lighthouseps.nl/", { stad: "Haarlem" }),
  b("Vlug Wonen", "https://www.vlugwonen.nl/", { stad: "Enschede" }),
  b("Twentse Verhuurmakelaar", "https://www.twentseverhuurmakelaar.nl/", { stad: "Enschede" }),
  b("Bricks Twente", "https://www.brickstwente.nl/", { stad: "Enschede" }),
  b("Twente Vast", "https://www.twentevast.nl/", { stad: "Enschede" }),
  b("Twente Invest", "https://www.twenteinvest.nl/", { stad: "Enschede" }),
  b("Vastgoedbeheer Keizer", "https://www.vastgoedbeheerkeizer.nl/"),
  b("Different Vastgoed", "https://www.differentvastgoed.nl/", { stad: "Apeldoorn" }),
  b("Vastgoed Verhuur Zwolle", "https://www.vvz.nl/", { stad: "Zwolle" }),
  b("Huis van Verhuur", "https://www.huisvanverhuur.nl/", { stad: "Zwolle" }),
  b("De Woningwinkel Zwolle", "https://www.dewoningwinkel.nl/", { stad: "Zwolle" }),
  b("Refind", "https://www.refind.nl/", { stad: "Zwolle" }),
  // Toegevoegd 26 december 2026: kantoren uit regionale overzichten, adres afgeleid van de naam
  b("FRIS Vastgoed Management", "https://www.fris.nl/", { stad: "Amsterdam" }),
  b("Housing Experts", "https://www.housingexperts.nl/", { stad: "Amsterdam" }),
  b("Grand Relocation", "https://www.grandrelocation.nl/", { stad: "Amsterdam" }),
  b("The Brokers Club", "https://www.thebrokersclub.nl/", { stad: "Amsterdam" }),
  b("Openbare Makelaardij", "https://www.openbaremakelaardij.nl/", { stad: "Amsterdam" }),
  b("The Property Agency", "https://www.thepropertyagency.nl/", { stad: "Amsterdam" }),
  b("Valerius Rentals", "https://www.valeriusrentals.nl/", { stad: "Amsterdam" }),
  b("Visch & Van Zeggelaar", "https://www.vischvanzeggelaar.nl/", { stad: "Amsterdam" }),
  b("Wooove", "https://www.wooove.nl/"),
  b("At Home Vastgoed Beheer", "https://www.athomevastgoed.nl/", { stad: "Rotterdam" }),
  b("EHR", "https://www.ehr.nl/"),
  b("Rent an Apartment", "https://www.rentanapartment.nl/", { stad: "Rotterdam" }),
  b("Realestate.nl", "https://www.realestate.nl/"),
  b("Stad en Land Makelaars", "https://www.stadenlandmakelaars.nl/", { stad: "Rotterdam" }),
  b("Uppmark", "https://www.uppmark.nl/", { stad: "Rotterdam" }),
  b("The Real Estate Company", "https://www.therealestatecompany.nl/", { stad: "Den Haag" }),
  b("Wobeco Housing Agency", "https://www.wobeco.nl/", { stad: "Den Haag" }),
  b("Expat & Real Estate", "https://www.expatrealestate.nl/", { stad: "Den Haag" }),
  b("Rent Valley", "https://www.rentvalley.nl/", { stad: "Den Haag" }),
  b("Level Real Estate", "https://www.levelrealestate.nl/", { stad: "Den Haag" }),
  b("Expat Residence", "https://www.expatresidence.nl/", { stad: "Den Haag" }),
  b("Kimmel & Co", "https://www.kimmel.nl/", { stad: "Den Haag" }),
  b("Infinitas Real Estate", "https://www.infinitasrealestate.nl/", { stad: "Den Haag" }),
  b("Atrium makelaars", "https://www.atriummakelaars.nl/", { stad: "Den Haag" }),
  b("Expata Real Estate", "https://www.expata.nl/", { stad: "Den Haag" }),
  b("Four Star Apartments", "https://www.fourstarapartments.nl/", { stad: "Den Haag" }),
  b("Jacobus Recourt Makelaars", "https://www.jacobusrecourt.nl/", { stad: "Den Haag" }),
  b("Lutz Real Estate", "https://www.lutzrealestate.nl/", { stad: "Den Haag" }),
  b("REC Vastgoed", "https://www.recvastgoed.nl/", { stad: "Groningen" }),
  b("STARCK in vastgoed", "https://www.starckinvastgoed.nl/", { stad: "Groningen" }),
  b("DVOG", "https://www.dvog.nl/", { stad: "Groningen" }),
  b("Kamminga & Partners", "https://www.kammingapartners.nl/", { stad: "Groningen" }),
  b("Lucas Klamer Makelaardij", "https://www.lucasklamer.nl/", { stad: "Groningen" }),
  b("Huurinc Housing", "https://www.huurinc.nl/", { stad: "Eindhoven" }),
  b("Lemon Suites", "https://www.lemonsuites.nl/", { stad: "Eindhoven" }),
  b("Zuid Beheer", "https://www.zuidbeheer.nl/", { stad: "Eindhoven" }),
  b("Extate Housing", "https://www.extate.nl/", { stad: "Eindhoven" }),
  b("RNC Wonen", "https://www.rncwonen.nl/", { stad: "Eindhoven" }),
  b("LIV Housing", "https://www.livhousing.nl/", { stad: "Eindhoven" }),
  b("DG Vesta", "https://www.dgvesta.nl/", { stad: "Eindhoven" }),
  b("KI-Makelaardij", "https://www.ki-makelaardij.nl/", { stad: "Eindhoven" }),
  b("Housing Totaal", "https://www.housingtotaal.nl/", { stad: "Eindhoven" }),
  b("My Housing", "https://www.myhousing.nl/", { stad: "Eindhoven" }),
  b("Huis Zelf Verhuren", "https://www.huiszelfverhuren.nl/"),
  b("Codomo", "https://www.codomo.nl/", { stad: "Amersfoort" }),
  b("Eemland Makelaardij", "https://www.eemlandmakelaardij.nl/", { stad: "Amersfoort" }),
  b("Houserenting4all", "https://www.houserenting4all.nl/"),
  b("Holland Real Estate", "https://www.hollandrealestate.nl/"),
  b("Fischer Verhuur", "https://www.fischerverhuur.nl/", { stad: "Amersfoort" }),
  b("Ditters Makelaars", "https://www.ditters.nl/", { stad: "Amersfoort" }),
  b("TienvoorWonen", "https://www.tienvoorwonen.nl/"),
  b("Regio Vastgoedmakelaars", "https://www.regiovastgoedmakelaars.nl/", { stad: "Amersfoort" }),
  b("MER Verhuurmakelaars", "https://www.merverhuurmakelaars.nl/"),
  // Toegevoegd 26 december 2026: 538 kandidaten uit openbare gidsen (o.a. housing-netherlands, CC BY 4.0)
  b("codomo.eu", "https://codomo.eu/homes/nl/en"),
  b("Roofz The Cohesion", "https://roofz.eu/huur/woningen"),
  b("Our Domain", "https://www.thisisourdomain.nl/book-now"),
  b("Momento", "https://www.momentoliving.com/nl/locations/netherlands/rijswijk"),
  b("Canvas Brainpark", "https://www.canvas-world.com/en/locations/netherlands/rotterdam/brainpark"),
  b("Magis Real Estate", "https://magisrealestate.com/for-rent"),
  b("Dam & Hague Coliving", "https://damcoliving.nl/"),
  b("Corporate Housing Factory", "https://www.corporatehousingfactory.com/"),
  b("LIV Residential", "https://livresidential.nl/huurwoningen"),
  b("hurenbijwooove.nl", "https://hurenbijwooove.nl/MenuID/85731/Woning/Verhuur/"),
  b("Nationaal Grondbezit", "https://www.nationaalgrondbezit.nl/"),
  b("Corpowonen (Staedion)", "https://www.corpowonen.nl/"),
  b("Woonstad free sector", "https://www.woonstadrotterdam.nl/aanbod/vrije-sector-huurwoning"),
  b("Nieuwbouw-in sites", "https://www.nieuwbouw-in-amsterdam.nl/"),
  b("Wonen in Den Haag", "https://wonenindenhaag.nl/nieuwbouw/"),
  b("Wonen in Rotterdam", "https://www.woneninrotterdam.nl/"),
  b("Amsterdam Woont", "https://www.amsterdamwoont.nl/"),
  b("DUWO", "https://www.duwo.nl/en/"),
  b("SSH Long Stay", "https://www.sshxl.nl/en"),
  b("Stadswonen Rotterdam", "https://www.stadswonenrotterdam.nl/en/how-it-works/Register"),
  b("De Key Short Stay", "https://dekeyshortstay.guestcompass.nl/de-key-student-accommodation"),
  b("Xior Student Housing", "https://www.xior-booking.com/"),
  b("THE FIZZ Leiden", "https://www.the-fizz.com/en/student-accommodation/leiden/"),
  b("Student Experience (Amstel, NDSM, Zuidas, Leiden)", "https://studentexperience.com/studios"),
  b("The Social Hub student stay", "https://www.thesocialhub.co/"),
  b("Plaza Resident Services (NewNewNew)", "https://plaza.newnewnew.space/en/"),
  b("International Student Housing Rotterdam (ISHR)", "https://ishr.nl"),
  b("RoomPlaza", "https://www.roomplaza.com/"),
  b("Student Housing The Hague", "https://www.studenthousingthehague.com/"),
  b("Homey Housing", "https://homeyhousing.com/?lang=en"),
  b("Room to Rent", "https://www.room-to-rent.nl/en_GB/"),
  b("Stayokay Student Stay", "https://stayokay.com/en/student-stay"),
  b("VoorUit", "https://www.vooruitproject.nl/vooruiter-worden"),
  b("Vestide", "https://rooms.vestide.nl/en/"),
  b("Lefier student rooms", "https://www.roommatch.nl/en/"),
  b("Nijestee", "https://www.nijestee.nl"),
  b("The Village Groningen", "https://www.thevillagegroningen.nl/"),
  b("SSH& (Nijmegen and Arnhem)", "https://www.sshn.nl/en/students-radboud-university"),
  b("Guesthouse Nijmegen (KLIKenHUUR)", "https://www.guesthousenijmegen.nl/en/home"),
  b("Stay4Pro", "https://stay4pro.com/housing-for-students-in-nijmegen-arnhem-and-wageningen/"),
  b("Student Housing Holland", "https://www.studenthousingholland.com/"),
  b("WonenBreburg exchange rooms (YourStudentRoom)", "https://www.yourstudentroom.nl"),
  b("Klik voor Kamers", "https://www.klikvoorkamers.nl"),
  b("Thuispoort Studentenwoningen", "https://www.thuispoortstudentenwoningen.nl/"),
  b("Gapph Mari\xEBnburg Campus", "https://www.gapph.nl/woonruimte/regulier/den-bosch/1446"),
  b("Idealis", "https://www.idealis.nl/en/i-am-looking-for-a-room/this-is-how-it-works/how-do-i-find-my-room-in-wageningen-or-ede"),
  b("Housing Wageningen", "https://www.housingwageningen.nl/"),
  b("Socius Wageningen (De Haarweg)", "https://www.sociuswonen.nl/wageningen/"),
  b("Van den Brink Onroerend Goed", "https://vandenbrinkverhuur.nl/en/"),
  b("Mijn Dak Amsterdam mid-rent and free sector", "https://amsterdam.mijndak.nl/"),
  b("Mijn Dak Utrecht mid-rent and free sector", "https://utrecht.mijndak.nl/"),
  b("Woonnet Rijnmond mid-rent and free sector", "https://www.woonnetrijnmond.nl/"),
  b("Woonnet Haaglanden mid-rent", "https://www.woonnet-haaglanden.nl/"),
  b("Eigen Haard mid-rent and free sector", "https://www.eigenhaard.nl/te-huur/vrije-sector-huur/zoek/"),
  b("Staedion free sector", "https://www.staedion.nl/ik-zoek/een-vrijesectorwoning"),
  b("Havensteder mid-rent and free sector", "https://www.havensteder.nl/te-huur-en-te-koop"),
  b("Portaal free sector", "https://www.portaal.nl/ik-zoek/vrije-sector-huurwoning/vrije-sector-huurwoning/"),
  b("Stayinc. (Wooninc mid-rent)", "https://middenhuur.stayinc.nl/"),
  b("WonenBreburg free sector", "https://www.wonenbreburg.nl/ik-zoek/huurwoning/vrije-sector-huurwoning/"),
  b("Talis free sector", "https://www.talis.nl/ik-zoek/vrije-sector-huurwoningen/wat-is-een-vrije-sector-huurwoning/"),
  b("Volkshuisvesting Arnhem free sector", "https://www.volkshuisvesting.nl/ik-zoek/vrije-sector-woningen/"),
  b("Lefier mid-rent and free sector", "https://www.lefier.nl/ik-zoek/vrije-sector-en-middenhuurwoningen/"),
  b("Woonpunt free sector", "https://www.woonpunt.nl/woning-zoeken/vrije-huur"),
  b("de Woningstichting Wageningen free sector", "https://www.wswageningen.nl/1/Een-woning-huren-voorwaarden-sociaal-vrije-sector/Vrije-huursector.html"),
  b("Zayaz", "https://www.zayaz.nl/ik-zoek"),
  b("Pro Housing / Pooters Makelaardij", "https://www.pro-housing.nl/en/"),
  b("La Fontaine Makelaardij", "https://www.lafontaine.nl/"),
  b("Expatdesk Nijmegen", "https://www.expatdesknijmegen.nl/"),
  b("Dutch Home Hunters", "https://dutchhomehunters.nl/renting-a-home/"),
  b("Homes for Expats", "https://homesforexpats.nl/home-rental-services/"),
  b("Xpat Housing Solutions", "https://xpathousingsolutions.nl/rental-solutions/"),
  b("Duinzigt Wonen", "https://www.duinzigt-wonen.nl/"),
  b("Expat Rental Scout", "https://www.expatrentalscout.com/"),
  b("Renthouse International", "https://www.renthouseinternational.com/"),
  b("Mie-Lan Kok", "https://www.makelaar.amsterdam/"),
  b("Huurstek", "https://www.huurstek.nl/"),
  b("agriteam.nl", "https://www.agriteam.nl/"),
  b("asper.nl", "https://www.asper.nl/"),
  b("baaijmakelaardij.nl", "https://www.baaijmakelaardij.nl/"),
  b("commandeurmakelaardij.nl", "https://www.commandeurmakelaardij.nl/"),
  b("craenenbergh.nl", "https://www.craenenbergh.nl/"),
  b("dehaanmakelaardij.nl", "https://www.dehaanmakelaardij.nl/"),
  b("grootnieuweboer.nl", "https://www.grootnieuweboer.nl/"),
  b("jongewaard-meijer.nl", "https://www.jongewaard-meijer.nl/"),
  b("klavermakelaardij.nl", "https://www.klavermakelaardij.nl/"),
  b("krk.nl", "https://www.krk.nl/"),
  b("bregman.nl", "https://www.bregman.nl/"),
  b("makelaarsland.nl", "https://www.makelaarsland.nl/"),
  b("meeus.com", "https://www.meeus.com/"),
  b("muldermakelaardij.nl", "https://www.muldermakelaardij.nl/"),
  b("ouwejanvastgoedadvies.nl", "https://www.ouwejanvastgoedadvies.nl/"),
  b("phverheul.nl", "https://www.phverheul.nl/"),
  b("pieters.nl", "https://www.pieters.nl/"),
  b("texelvastgoed.nl", "https://www.texelvastgoed.nl/"),
  b("vanoverbeek.nl", "https://www.vanoverbeek.nl/"),
  b("vsomakelaars.nl", "https://www.vsomakelaars.nl/"),
  b("boog-makelaardij.nl", "https://www.boog-makelaardij.nl/"),
  b("brandtmakelaars.nl", "https://www.brandtmakelaars.nl/"),
  b("buijsregiomakelaars.nl", "https://www.buijsregiomakelaars.nl/"),
  b("danwiljewonen.nl", "https://www.danwiljewonen.nl/"),
  b("domicilium.nl", "https://www.domicilium.nl/"),
  b("duyst.nl", "https://www.duyst.nl/"),
  b("dynamis.nl", "https://www.dynamis.nl/"),
  b("govaert.nl", "https://www.govaert.nl/"),
  b("hendriks.nl", "https://www.hendriks.nl/"),
  b("herbrink.nl", "https://www.herbrink.nl/"),
  b("hetmooistehuis.nl", "https://www.hetmooistehuis.nl/"),
  b("holenmolenbeek.nl", "https://www.holenmolenbeek.nl/"),
  b("marinusjansen.nl", "https://www.marinusjansen.nl/"),
  b("drieklomp.nl", "https://www.drieklomp.nl/"),
  b("margavanknapen.nl", "https://www.margavanknapen.nl/"),
  b("schoofmakelaardij.nl", "https://www.schoofmakelaardij.nl/"),
  b("mnm.nl", "https://www.mnm.nl/"),
  b("nefkens.com", "https://www.nefkens.com/"),
  b("rebm.nl", "https://www.rebm.nl/"),
  b("snel-makelaardij.nl", "https://www.snel-makelaardij.nl/"),
  b("soestdijkmakelaardij.nl", "https://www.soestdijkmakelaardij.nl/"),
  b("vandeloosdrecht.nl", "https://www.vandeloosdrecht.nl/"),
  b("vanderhoekmakelaardij.nl", "https://www.vanderhoekmakelaardij.nl/"),
  b("taxatie-amsterdam.nl", "https://www.taxatie-amsterdam.nl/"),
  b("koophuis.nl", "https://www.koophuis.nl/"),
  b("nicotel.nl", "https://www.nicotel.nl/"),
  b("ohlenbusch.nl", "https://www.ohlenbusch.nl/"),
  b("owenfield.nl", "https://www.owenfield.nl/"),
  b("parree.nl", "https://www.parree.nl/"),
  b("poelwijck-sweers.nl", "https://www.poelwijck-sweers.nl/"),
  b("poundwise.nl", "https://www.poundwise.nl/"),
  b("reliplan.nl", "https://www.reliplan.nl/"),
  b("renthouse.nl", "https://www.renthouse.nl/"),
  b("awsabel.nl", "https://www.awsabel.nl/"),
  b("scholten.nl", "https://www.scholten.nl/"),
  b("makelaar.com", "https://www.makelaar.com/"),
  b("nvbergkwartier.nl", "https://www.nvbergkwartier.nl/"),
  b("bieze-makelaars.nl", "https://www.bieze-makelaars.nl/"),
  b("bisterbosch.nl", "https://www.bisterbosch.nl/"),
  b("biezemakelaars.nl", "https://www.biezemakelaars.nl/"),
  b("eckhuys.nl", "https://www.eckhuys.nl/"),
  b("egginkmaalderink.nl", "https://www.egginkmaalderink.nl/"),
  b("elizen-vastgoed.nl", "https://www.elizen-vastgoed.nl/"),
  b("landheeren.nl", "https://www.landheeren.nl/"),
  b("vincent-makelaars.nl", "https://www.vincent-makelaars.nl/"),
  b("oost.nl", "https://www.oost.nl/"),
  b("remax.nl", "https://www.remax.nl/"),
  b("rodenburg.nl", "https://www.rodenburg.nl/"),
  b("tbb.nl", "https://www.tbb.nl/"),
  b("tenhag.nl", "https://www.tenhag.nl/"),
  b("terriet.nl", "https://www.terriet.nl/"),
  b("thoma.nl", "https://www.thoma.nl/"),
  b("vanderworp.nl", "https://www.vanderworp.nl/"),
  b("vanvlietmakelaardij.nl", "https://www.vanvlietmakelaardij.nl/"),
  b("mauritshuis-verhuur.nl", "https://www.mauritshuis-verhuur.nl/"),
  b("woontevree.nl", "https://www.woontevree.nl/"),
  b("arnsdeleeuw.nl", "https://www.arnsdeleeuw.nl/"),
  b("barneveld-schuurman.nl", "https://www.barneveld-schuurman.nl/"),
  b("breunissenmakelaars.nl", "https://www.breunissenmakelaars.nl/"),
  b("heleenbeekhuizen.nl", "https://www.heleenbeekhuizen.nl/"),
  b("kuipermakelaardij.nl", "https://www.kuipermakelaardij.nl/"),
  b("engelsing.nl", "https://www.engelsing.nl/"),
  b("woonvast.nl", "https://www.woonvast.nl/"),
  b("stmakelaars.nl", "https://www.stmakelaars.nl/"),
  b("talsmamakelaardij.nl", "https://www.talsmamakelaardij.nl/"),
  b("vandijkmakelaars.nl", "https://www.vandijkmakelaars.nl/"),
  b("vanekgarantiemakelaars.nl", "https://www.vanekgarantiemakelaars.nl/"),
  b("janscheffer.nl", "https://www.janscheffer.nl/"),
  b("voorhoeve.nl", "https://www.voorhoeve.nl/"),
  b("woonderijen.nl", "https://www.woonderijen.nl/"),
  b("cantrijnmakelaardij.nl", "https://www.cantrijnmakelaardij.nl/"),
  b("castelijn-makelaardij.nl", "https://www.castelijn-makelaardij.nl/"),
  b("claassenmakelaardij.nl", "https://www.claassenmakelaardij.nl/"),
  b("deboerstorimans.nl", "https://www.deboerstorimans.nl/"),
  b("duine.nl", "https://www.duine.nl/"),
  b("futuranet.nl", "https://www.futuranet.nl/"),
  b("heijblommakelaardij.nl", "https://www.heijblommakelaardij.nl/"),
  b("helmigmakelaardij.nl", "https://www.helmigmakelaardij.nl/"),
  b("kodawoningbeheer.nl", "https://www.kodawoningbeheer.nl/"),
  b("ludovandereijken.nl", "https://www.ludovandereijken.nl/"),
  b("akkermakelaardij.nl", "https://www.akkermakelaardij.nl/"),
  b("bernheze.nl", "https://www.bernheze.nl/"),
  b("bijzonderwonen.com", "https://www.bijzonderwonen.com/"),
  b("hetwaarehuis.nl", "https://www.hetwaarehuis.nl/"),
  b("hofstedemakelaardij.nl", "https://www.hofstedemakelaardij.nl/"),
  b("viermakelaars.nl", "https://www.viermakelaars.nl/"),
  b("lelieveldmakelaardij.com", "https://www.lelieveldmakelaardij.com/"),
  b("maasrbm.nl", "https://www.maasrbm.nl/"),
  b("vandenboerog.nl", "https://www.vandenboerog.nl/"),
  b("matrixvastgoed.nl", "https://www.matrixvastgoed.nl/"),
  b("quintes.nl", "https://www.quintes.nl/"),
  b("rspmakelaars.nl", "https://www.rspmakelaars.nl/"),
  b("rspwonen.nl", "https://www.rspwonen.nl/"),
  b("weteringvastgoed.nl", "https://www.weteringvastgoed.nl/"),
  b("bergenbroek.nl", "https://www.bergenbroek.nl/"),
  b("krabben.nl", "https://www.krabben.nl/"),
  b("woonaccent.nl", "https://www.woonaccent.nl/"),
  b("belderbos.nl", "https://www.belderbos.nl/"),
  b("bjornd.nl", "https://www.bjornd.nl/"),
  b("bvl.nl", "https://www.bvl.nl/"),
  b("frisia.nl", "https://www.frisia.nl/"),
  b("duinzigt.nl", "https://www.duinzigt.nl/"),
  b("recourt.nl", "https://www.recourt.nl/"),
  b("remax-exclusief.nl", "https://www.remax-exclusief.nl/"),
  b("schielandborsboom.nl", "https://www.schielandborsboom.nl/"),
  b("hof-rijnland.nl", "https://www.hof-rijnland.nl/"),
  b("van-as.nl", "https://www.van-as.nl/"),
  b("vanbrero-breugem.nl", "https://www.vanbrero-breugem.nl/"),
  b("vandaalmakelaardij.nl", "https://www.vandaalmakelaardij.nl/"),
  b("kopersmakelaar.nl", "https://www.kopersmakelaar.nl/"),
  b("real-estate.nl", "https://www.real-estate.nl/"),
  b("wvoorwonen.nl", "https://www.wvoorwonen.nl/"),
  b("benevia.nl", "https://www.benevia.nl/"),
  b("boogerman.nl", "https://www.boogerman.nl/"),
  b("bremavo.nl", "https://www.bremavo.nl/"),
  b("landerije.nl", "https://www.landerije.nl/"),
  b("makelaardijdejong.nl", "https://www.makelaardijdejong.nl/"),
  b("demakelaarsvanaltena.nl", "https://www.demakelaarsvanaltena.nl/"),
  b("fransmulder.nl", "https://www.fransmulder.nl/"),
  b("lydios.nl", "https://www.lydios.nl/"),
  b("kooyman.com", "https://www.kooyman.com/"),
  b("vanderbrugge.nl", "https://www.vanderbrugge.nl/"),
  b("vanvliet.net", "https://www.vanvliet.net/"),
  b("waltmann.com", "https://www.waltmann.com/"),
  b("wisse.nl", "https://www.wisse.nl/"),
  b("berghave.nl", "https://www.berghave.nl/"),
  b("boelensjorritsma.nl", "https://www.boelensjorritsma.nl/"),
  b("grensmakelaar.com", "https://www.grensmakelaar.com/"),
  b("hoepman.nl", "https://www.hoepman.nl/"),
  b("huisadviesgroep.nl", "https://www.huisadviesgroep.nl/"),
  b("huisexpert.nl", "https://www.huisexpert.nl/"),
  b("hup-fidom.nl", "https://www.hup-fidom.nl/"),
  b("lamberink.nl", "https://www.lamberink.nl/"),
  b("mijnmakelaar.nl", "https://www.mijnmakelaar.nl/"),
  b("era.nl", "https://www.era.nl/"),
  b("oostingmakelaars.nl", "https://www.oostingmakelaars.nl/"),
  b("remax-hoogeveen.nl", "https://www.remax-hoogeveen.nl/"),
  b("roelofberg.nl", "https://www.roelofberg.nl/"),
  b("schelhaas.com", "https://www.schelhaas.com/"),
  b("steenhuis.nl", "https://www.steenhuis.nl/"),
  b("saoz.nl", "https://www.saoz.nl/"),
  b("abmakelaars.nl", "https://www.abmakelaars.nl/"),
  b("heuvel.nl", "https://www.heuvel.nl/"),
  b("bastian-visser.nl", "https://www.bastian-visser.nl/"),
  b("best-intermediair.nl", "https://www.best-intermediair.nl/"),
  b("bossers-fitters.nl", "https://www.bossers-fitters.nl/"),
  b("clercx-liebau.nl", "https://www.clercx-liebau.nl/"),
  b("edwillems.nl", "https://www.edwillems.nl/"),
  b("alberti.nl", "https://www.alberti.nl/"),
  b("hilverdamakelaars.nl", "https://www.hilverdamakelaars.nl/"),
  b("maasmakelaars.nl", "https://www.maasmakelaars.nl/"),
  b("mgm-makelaardij.nl", "https://www.mgm-makelaardij.nl/"),
  b("a-b.nl", "https://www.a-b.nl/"),
  b("berkkerkhof.nl", "https://www.berkkerkhof.nl/"),
  b("vanderheijdenmakelaardij.nl", "https://www.vanderheijdenmakelaardij.nl/"),
  b("vanhovenenoomen.nl", "https://www.vanhovenenoomen.nl/"),
  b("vansantvoort.nl", "https://www.vansantvoort.nl/"),
  b("vmg-makelaars.nl", "https://www.vmg-makelaars.nl/"),
  b("avoort.nl", "https://www.avoort.nl/"),
  b("de-munt.nl", "https://www.de-munt.nl/"),
  b("dewitmakelaars.nl", "https://www.dewitmakelaars.nl/"),
  b("estatum.nl", "https://www.estatum.nl/"),
  b("flipse.nu", "https://www.flipse.nu/"),
  b("hermusmakelaardij.nl", "https://www.hermusmakelaardij.nl/"),
  b("koelie.nl", "https://www.koelie.nl/"),
  b("nienaber.nl", "https://www.nienaber.nl/"),
  b("schoeman.nl", "https://www.schoeman.nl/"),
  b("sinkebv.nl", "https://www.sinkebv.nl/"),
  b("thijssenvastgoed.nl", "https://www.thijssenvastgoed.nl/"),
  b("vandermeeradviesgroep.nl", "https://www.vandermeeradviesgroep.nl/"),
  b("vantrigtenpartners.nl", "https://www.vantrigtenpartners.nl/"),
  b("vva.nl", "https://www.vva.nl/"),
  b("makelaardijvanwijnen.nl", "https://www.makelaardijvanwijnen.nl/"),
  b("vanwestrhenen.nl", "https://www.vanwestrhenen.nl/"),
  b("wouters.net", "https://www.wouters.net/"),
  b("a7makelaars.nl", "https://www.a7makelaars.nl/"),
  b("agricola.nl", "https://www.agricola.nl/"),
  b("agrivastgoed.nl", "https://www.agrivastgoed.nl/"),
  b("barteld.nl", "https://www.barteld.nl/"),
  b("dijkstramakelaars.nl", "https://www.dijkstramakelaars.nl/"),
  b("feenstra-bv.nl", "https://www.feenstra-bv.nl/"),
  b("makelaardij-friesland.nl", "https://www.makelaardij-friesland.nl/"),
  b("garantiemakelaars.nl", "https://www.garantiemakelaars.nl/"),
  b("hetalternatief.nl", "https://www.hetalternatief.nl/"),
  b("jandhettema.nl", "https://www.jandhettema.nl/"),
  b("roosenburg-makelaardij.nl", "https://www.roosenburg-makelaardij.nl/"),
  b("vandervelde-hoen.nl", "https://www.vandervelde-hoen.nl/"),
  b("woonstijlmakelaars.nl", "https://www.woonstijlmakelaars.nl/"),
  b("boertjes.nl", "https://www.boertjes.nl/"),
  b("garantiemakelaar.nl", "https://www.garantiemakelaar.nl/"),
  b("guijt.nl", "https://www.guijt.nl/"),
  b("hijnekamp.nl", "https://www.hijnekamp.nl/"),
  b("jillisbaggerman.nl", "https://www.jillisbaggerman.nl/"),
  b("kroezen.nl", "https://www.kroezen.nl/"),
  b("roerdinkholder.nl", "https://www.roerdinkholder.nl/"),
  b("snelderzijlstra.nl", "https://www.snelderzijlstra.nl/"),
  b("willemsen.nl", "https://www.willemsen.nl/"),
  b("broringmakelaars.nl", "https://www.broringmakelaars.nl/"),
  b("glasshousesite.com", "https://www.glasshousesite.com/"),
  b("gooilandmakelaardij.nl", "https://www.gooilandmakelaardij.nl/"),
  b("helenknoop.nl", "https://www.helenknoop.nl/"),
  b("heyen.nl", "https://www.heyen.nl/"),
  b("holland-house.nu", "https://www.holland-house.nu/"),
  b("lubbersmakelaardij.nl", "https://www.lubbersmakelaardij.nl/"),
  b("floberg.nl", "https://www.floberg.nl/"),
  b("dop.nl", "https://www.dop.nl/"),
  b("spijkermakelaardij.nl", "https://www.spijkermakelaardij.nl/"),
  b("alfredbakker.nl", "https://www.alfredbakker.nl/"),
  b("beter-wonen.nl", "https://www.beter-wonen.nl/"),
  b("havingamakelaardij.nl", "https://www.havingamakelaardij.nl/"),
  b("hopma.nl", "https://www.hopma.nl/"),
  b("johnschokker.nl", "https://www.johnschokker.nl/"),
  b("lagro.nl", "https://www.lagro.nl/"),
  b("vansantendehoog.nl", "https://www.vansantendehoog.nl/"),
  b("mennes.nl", "https://www.mennes.nl/"),
  b("ommelandmakelaardij.nl", "https://www.ommelandmakelaardij.nl/"),
  b("huisvestingsadvies.nl", "https://www.huisvestingsadvies.nl/"),
  b("riantmakelaars.nl", "https://www.riantmakelaars.nl/"),
  b("schreuder-makelaars.nl", "https://www.schreuder-makelaars.nl/"),
  b("stadenregio.nl", "https://www.stadenregio.nl/"),
  b("suurland-makelaardij.nl", "https://www.suurland-makelaardij.nl/"),
  b("tebbenstorringa.nl", "https://www.tebbenstorringa.nl/"),
  b("makelaardij-visser.nl", "https://www.makelaardij-visser.nl/"),
  b("zeeven.nl", "https://www.zeeven.nl/"),
  b("boschenduyn.nl", "https://www.boschenduyn.nl/"),
  b("debiemakelaardij.nl", "https://www.debiemakelaardij.nl/"),
  b("deleeuw.nl", "https://www.deleeuw.nl/"),
  b("jeroenvandenboogaard.nl", "https://www.jeroenvandenboogaard.nl/"),
  b("kdmakelaars.nl", "https://www.kdmakelaars.nl/"),
  b("mvmmakelaardij.nl", "https://www.mvmmakelaardij.nl/"),
  b("mielankok.nl", "https://www.mielankok.nl/"),
  b("topar.nl", "https://www.topar.nl/"),
  b("van-erp.nl", "https://www.van-erp.nl/"),
  b("vangroenigen.nl", "https://www.vangroenigen.nl/"),
  b("vanregteren.nl", "https://www.vanregteren.nl/"),
  b("vastgoedadviesgroep.nl", "https://www.vastgoedadviesgroep.nl/"),
  b("wildeboer.nl", "https://www.wildeboer.nl/"),
  b("grasmakelaardij.nl", "https://www.grasmakelaardij.nl/"),
  b("benlvastgoed.nl", "https://www.benlvastgoed.nl/"),
  b("achterveld.com", "https://www.achterveld.com/"),
  b("basis.nl", "https://www.basis.nl/"),
  b("bonnike.nl", "https://www.bonnike.nl/"),
  b("chantallefeber.nl", "https://www.chantallefeber.nl/"),
  b("deerenberg.nl", "https://www.deerenberg.nl/"),
  b("fidesmakelaardij.nl", "https://www.fidesmakelaardij.nl/"),
  b("graalmakelaardij.nl", "https://www.graalmakelaardij.nl/"),
  b("hof-makelaardij.nl", "https://www.hof-makelaardij.nl/"),
  b("meer-advies.nl", "https://www.meer-advies.nl/"),
  b("vijfsterrenleiden.nl", "https://www.vijfsterrenleiden.nl/"),
  b("voorham.nl", "https://www.voorham.nl/"),
  b("zenr.nl", "https://www.zenr.nl/"),
  b("abovastgoed.nl", "https://www.abovastgoed.nl/"),
  b("beaufortmakelaars.nl", "https://www.beaufortmakelaars.nl/"),
  b("buiten.nu", "https://www.buiten.nu/"),
  b("claase.nl", "https://www.claase.nl/"),
  b("empe-makelaars.nl", "https://www.empe-makelaars.nl/"),
  b("hermsenmakelaars.nl", "https://www.hermsenmakelaars.nl/"),
  b("hestia.nl", "https://www.hestia.nl/"),
  b("hetagiohuys.nl", "https://www.hetagiohuys.nl/"),
  b("kolmeijermakelaars.nl", "https://www.kolmeijermakelaars.nl/"),
  b("twanpoels.nl", "https://www.twanpoels.nl/"),
  b("robdisbergen.nl", "https://www.robdisbergen.nl/"),
  b("soeteman.nl", "https://www.soeteman.nl/"),
  b("strijboschthunnissen.nl", "https://www.strijboschthunnissen.nl/"),
  b("vanhezewijkenstoffels.nl", "https://www.vanhezewijkenstoffels.nl/"),
  b("vijn-vastgoed.nl", "https://www.vijn-vastgoed.nl/"),
  b("vrijdag-debekker.nl", "https://www.vrijdag-debekker.nl/"),
  b("woonexpertise.nl", "https://www.woonexpertise.nl/"),
  b("koningwitzier.nl", "https://www.koningwitzier.nl/"),
  b("hartvanbrabantmakelaardij.nl", "https://www.hartvanbrabantmakelaardij.nl/"),
  b("loever.nl", "https://www.loever.nl/"),
  b("naber.nl", "https://www.naber.nl/"),
  b("vandenheuvel.nl", "https://www.vandenheuvel.nl/"),
  b("vandersande.nl", "https://www.vandersande.nl/"),
  b("vermeulen.nu", "https://www.vermeulen.nu/"),
  b("bangert.nl", "https://www.bangert.nl/"),
  b("barnhoornvermeer.nl", "https://www.barnhoornvermeer.nl/"),
  b("dejager.nl", "https://www.dejager.nl/"),
  b("draijer.com", "https://www.draijer.com/"),
  b("eilandenog.nl", "https://www.eilandenog.nl/"),
  b("hakkenbroekhousing.nl", "https://www.hakkenbroekhousing.nl/"),
  b("ibluemakelaars.nl", "https://www.ibluemakelaars.nl/"),
  b("koudijs.nl", "https://www.koudijs.nl/"),
  b("kooplenstra.nl", "https://www.kooplenstra.nl/"),
  b("van-maarschalkerwaart.nl", "https://www.van-maarschalkerwaart.nl/"),
  b("makelaarshuis.nl", "https://www.makelaarshuis.nl/"),
  b("matchmakers.nl", "https://www.matchmakers.nl/"),
  b("moerland.nl", "https://www.moerland.nl/"),
  b("mooijekindvleut.nl", "https://www.mooijekindvleut.nl/"),
  b("nemass.nl", "https://www.nemass.nl/"),
  b("nieuwwestmakelaardij.nl", "https://www.nieuwwestmakelaardij.nl/"),
  b("stradmeijer.nl", "https://www.stradmeijer.nl/"),
  b("vandesteege.nl", "https://www.vandesteege.nl/"),
  b("vandenbrink.nl", "https://www.vandenbrink.nl/"),
  b("vanderwimwuthrich.nl", "https://www.vanderwimwuthrich.nl/"),
  b("voogd.nl", "https://www.voogd.nl/"),
  b("willemspark.nl", "https://www.willemspark.nl/"),
  b("a75.nl", "https://www.a75.nl/"),
  b("ab-makelaardij.nl", "https://www.ab-makelaardij.nl/"),
  b("coenabsil.nl", "https://www.coenabsil.nl/"),
  b("dronkersvastgoed.nl", "https://www.dronkersvastgoed.nl/"),
  b("pmned.com", "https://www.pmned.com/"),
  b("lenders-makelaardij.com", "https://www.lenders-makelaardij.com/"),
  b("homevision.nl", "https://www.homevision.nl/"),
  b("eugeneschreinemachers.nl", "https://www.eugeneschreinemachers.nl/"),
  b("raemaekers.nl", "https://www.raemaekers.nl/"),
  b("roblommers.nl", "https://www.roblommers.nl/"),
  b("sannen.nl", "https://www.sannen.nl/"),
  b("laenen.nl", "https://www.laenen.nl/"),
  b("vetebe.nl", "https://www.vetebe.nl/"),
  b("witte-verheul.nl", "https://www.witte-verheul.nl/"),
  b("danes-makelaardij.nl", "https://www.danes-makelaardij.nl/"),
  b("dekkersmakelaars.nl", "https://www.dekkersmakelaars.nl/"),
  b("deterink.nl", "https://www.deterink.nl/"),
  b("makelaardijetiebolt.nl", "https://www.makelaardijetiebolt.nl/"),
  b("etpmakelaars.nl", "https://www.etpmakelaars.nl/"),
  b("fransmakelaardij.nl", "https://www.fransmakelaardij.nl/"),
  b("hannink.nl", "https://www.hannink.nl/"),
  b("kamerbeek.nl", "https://www.kamerbeek.nl/"),
  b("leverink-assen.nl", "https://www.leverink-assen.nl/"),
  b("postmadeventer.nl", "https://www.postmadeventer.nl/"),
  b("rensen.nl", "https://www.rensen.nl/"),
  b("schakel.nl", "https://www.schakel.nl/"),
  b("schlichter.nl", "https://www.schlichter.nl/"),
  b("makelaarsteggink.nl", "https://www.makelaarsteggink.nl/"),
  b("timmerhuis-og.com", "https://www.timmerhuis-og.com/"),
  b("zwijnenbergmakelaars.nl", "https://www.zwijnenbergmakelaars.nl/"),
  b("abram.nl", "https://www.abram.nl/"),
  b("alphamakelaardij.nl", "https://www.alphamakelaardij.nl/"),
  b("ankebodewes.nl", "https://www.ankebodewes.nl/"),
  b("conformmakelaars.nl", "https://www.conformmakelaars.nl/"),
  b("degratismakelaar.nl", "https://www.degratismakelaar.nl/"),
  b("demik.nl", "https://www.demik.nl/"),
  b("fonk.nl", "https://www.fonk.nl/"),
  b("hbf-rental.nl", "https://www.hbf-rental.nl/"),
  b("langejan.com", "https://www.langejan.com/"),
  b("matchmakelaars.nl", "https://www.matchmakelaars.nl/"),
  b("prinsmakelaardij.nl", "https://www.prinsmakelaardij.nl/"),
  b("stadenland.nl", "https://www.stadenland.nl/"),
  b("vormvastgoed.nl", "https://www.vormvastgoed.nl/"),
  b("vinck-makelaardij.nl", "https://www.vinck-makelaardij.nl/"),
  b("wonenmvm.nl", "https://www.wonenmvm.nl/"),
  b("debontmakelaardij.nl", "https://www.debontmakelaardij.nl/"),
  b("kamerbemiddelingtilburg.nl", "https://www.kamerbemiddelingtilburg.nl/"),
  b("koophuishaaren.nl", "https://www.koophuishaaren.nl/"),
  b("kroonhuis.nl", "https://www.kroonhuis.nl/"),
  b("lbb.nl", "https://www.lbb.nl/"),
  b("benk.nl", "https://www.benk.nl/"),
  b("enning.nl", "https://www.enning.nl/"),
  b("kamphuismakelaars.nl", "https://www.kamphuismakelaars.nl/"),
  b("kromhofpullen.nl", "https://www.kromhofpullen.nl/"),
  b("lookin.nl", "https://www.lookin.nl/"),
  b("postjr.nl", "https://www.postjr.nl/"),
  b("prismamakelaars.nl", "https://www.prismamakelaars.nl/"),
  b("schasfoortmakelaars.nl", "https://www.schasfoortmakelaars.nl/"),
  b("thb.nl", "https://www.thb.nl/"),
  b("wormgoor.net", "https://www.wormgoor.net/"),
  b("aarendonk.nl", "https://www.aarendonk.nl/"),
  b("ansdewijn.nl", "https://www.ansdewijn.nl/"),
  b("burglandmakelaars.nl", "https://www.burglandmakelaars.nl/"),
  b("degiermakelaars.nl", "https://www.degiermakelaars.nl/"),
  b("diepeveenmakelaars.nl", "https://www.diepeveenmakelaars.nl/"),
  b("excellentmakelaardij.nl", "https://www.excellentmakelaardij.nl/"),
  b("gevaertmakelaars.nl", "https://www.gevaertmakelaars.nl/"),
  b("giesberts.nl", "https://www.giesberts.nl/"),
  b("gradajager.nl", "https://www.gradajager.nl/"),
  b("keesvanessen.nl", "https://www.keesvanessen.nl/"),
  b("kerckewijck.nl", "https://www.kerckewijck.nl/"),
  b("ludenhoff.nl", "https://www.ludenhoff.nl/"),
  b("dekeizer.nl", "https://www.dekeizer.nl/"),
  b("muus-ijzerman.nl", "https://www.muus-ijzerman.nl/"),
  b("nellekealbers.nl", "https://www.nellekealbers.nl/"),
  b("thijssenmakelaars.nl", "https://www.thijssenmakelaars.nl/"),
  b("prominentvastgoed.nl", "https://www.prominentvastgoed.nl/"),
  b("roelsemakelaardij.nl", "https://www.roelsemakelaardij.nl/"),
  b("ruijgrok.nl", "https://www.ruijgrok.nl/"),
  b("vanbrandwijk.nl", "https://www.vanbrandwijk.nl/"),
  b("vanee.nl", "https://www.vanee.nl/"),
  b("van-schuppen.nl", "https://www.van-schuppen.nl/"),
  b("makelaardij-witte.nl", "https://www.makelaardij-witte.nl/"),
  b("arthurdebock.nl", "https://www.arthurdebock.nl/"),
  b("brantjes.nl", "https://www.brantjes.nl/"),
  b("fris-makelaars.nl", "https://www.fris-makelaars.nl/"),
  b("frisgroep.nl", "https://www.frisgroep.nl/"),
  b("hvms.nl", "https://www.hvms.nl/"),
  b("kocken.nl", "https://www.kocken.nl/"),
  b("voet-velden.nl", "https://www.voet-velden.nl/"),
  b("prismaat.nl", "https://www.prismaat.nl/"),
  b("vlieg.nl", "https://www.vlieg.nl/"),
  b("volkertbv.nl", "https://www.volkertbv.nl/"),
  b("bruggemangroep.nl", "https://www.bruggemangroep.nl/"),
  b("de-meijer.nl", "https://www.de-meijer.nl/"),
  b("dedobbelaere.nl", "https://www.dedobbelaere.nl/"),
  b("deltamakelaardij.nl", "https://www.deltamakelaardij.nl/"),
  b("hopmansengeense.nl", "https://www.hopmansengeense.nl/"),
  b("ceeskole.nl", "https://www.ceeskole.nl/"),
  b("leunis.nl", "https://www.leunis.nl/"),
  b("neeskens.com", "https://www.neeskens.com/"),
  b("orisantmakelaardij.nl", "https://www.orisantmakelaardij.nl/"),
  b("reham.nl", "https://www.reham.nl/"),
  b("schinkeldeweerd.nl", "https://www.schinkeldeweerd.nl/"),
  b("steendijk.nl", "https://www.steendijk.nl/"),
  b("tournoismakelaardij.nl", "https://www.tournoismakelaardij.nl/"),
  b("vdslikke.nl", "https://www.vdslikke.nl/"),
  b("vermeulen-makelaardij.nl", "https://www.vermeulen-makelaardij.nl/"),
  b("wbroecke.nl", "https://www.wbroecke.nl/"),
  b("dejongvastgoed.nl", "https://www.dejongvastgoed.nl/"),
  b("devilee.nl", "https://www.devilee.nl/"),
  b("kolpa.nl", "https://www.kolpa.nl/"),
  b("koppers.nl", "https://www.koppers.nl/"),
  b("maeslanden.nl", "https://www.maeslanden.nl/"),
  b("manhave.com", "https://www.manhave.com/"),
  b("nadorp.nl", "https://www.nadorp.nl/"),
  b("rob-swart.nl", "https://www.rob-swart.nl/"),
  b("veva.nl", "https://www.veva.nl/"),
  b("vansanten.nl", "https://www.vansanten.nl/"),
  b("van-zee.nl", "https://www.van-zee.nl/"),
  b("vijverberg.nl", "https://www.vijverberg.nl/"),
  b("voorberg.nl", "https://www.voorberg.nl/"),
  b("aelmans.com", "https://www.aelmans.com/"),
  b("dosvgm.nl", "https://www.dosvgm.nl/"),
  b("erikbessems.com", "https://www.erikbessems.com/"),
  b("horsten.nl", "https://www.horsten.nl/"),
  b("kerkhoffs.nl", "https://www.kerkhoffs.nl/"),
  b("leobeckers.nl", "https://www.leobeckers.nl/"),
  b("maaslandbeheer.nl", "https://www.maaslandbeheer.nl/"),
  b("mertens.nl", "https://www.mertens.nl/"),
  b("residence-housing.nl", "https://www.residence-housing.nl/"),
  b("dassen.nl", "https://www.dassen.nl/"),
  b("rsp.nl", "https://www.rsp.nl/"),
  b("ruijters.nl", "https://www.ruijters.nl/"),
  b("timmersentimmers.nl", "https://www.timmersentimmers.nl/"),
  b("vijgen.nl", "https://www.vijgen.nl/"),
  b("aara.nl", "https://www.aara.nl/"),
  b("agricom.com", "https://www.agricom.com/"),
  b("degraafvanvilsteren.nl", "https://www.degraafvanvilsteren.nl/"),
  b("jecemoon.nl", "https://www.jecemoon.nl/"),
  b("leyten-vdlinde.nl", "https://www.leyten-vdlinde.nl/"),
  b("slot-poortman.nl", "https://www.slot-poortman.nl/"),
  b("steegro.nl", "https://www.steegro.nl/"),
  b("unicusmakelaardij.nl", "https://www.unicusmakelaardij.nl/"),
  b("woltjer.nl", "https://www.woltjer.nl/")
];

// src/robots.mjs
function parseRobots(text) {
  const groepen = [];
  let huidig = null;
  let vorigeWasAgent = false;
  for (const ruw of String(text || "").split(/\r?\n/)) {
    const regel = ruw.replace(/#.*$/, "").trim();
    if (!regel) continue;
    const i = regel.indexOf(":");
    if (i < 0) continue;
    const sleutel2 = regel.slice(0, i).trim().toLowerCase();
    const waarde = regel.slice(i + 1).trim();
    if (sleutel2 === "user-agent") {
      if (!huidig || !vorigeWasAgent) {
        huidig = { agents: [], regels: [], delay: null };
        groepen.push(huidig);
      }
      huidig.agents.push(waarde.toLowerCase());
      vorigeWasAgent = true;
      continue;
    }
    vorigeWasAgent = false;
    if (!huidig) continue;
    if (sleutel2 === "allow" || sleutel2 === "disallow") {
      huidig.regels.push({ allow: sleutel2 === "allow", pad: waarde });
    } else if (sleutel2 === "crawl-delay") {
      const n = Number(waarde.replace(",", "."));
      if (Number.isFinite(n) && n >= 0) huidig.delay = n;
    }
  }
  return groepen;
}
function groepVoor(groepen, userAgent) {
  const token = String(userAgent || "").toLowerCase().split(/[\/\s]/)[0];
  let beste = null;
  let lengte = -1;
  for (const g of groepen) {
    for (const a of g.agents) {
      if (a === "*") {
        if (lengte < 0) {
          beste = g;
          lengte = 0;
        }
      } else if (a && token.includes(a) && a.length > lengte) {
        beste = g;
        lengte = a.length;
      }
    }
  }
  return beste;
}
function patroon(pad) {
  const anker = pad.endsWith("$");
  const kern = anker ? pad.slice(0, -1) : pad;
  const re = kern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*");
  return new RegExp("^" + re + (anker ? "$" : ""));
}
function isAllowed(groepen, userAgent, padMetQuery) {
  const g = groepVoor(groepen, userAgent);
  if (!g) return true;
  let beste = null;
  for (const r of g.regels) {
    if (!r.pad) continue;
    if (!patroon(r.pad).test(padMetQuery)) continue;
    if (!beste || r.pad.length > beste.pad.length || r.pad.length === beste.pad.length && r.allow) beste = r;
  }
  return beste ? beste.allow : true;
}
function crawlDelay(groepen, userAgent) {
  const g = groepVoor(groepen, userAgent);
  return g && g.delay != null ? g.delay : null;
}

// src/fetcher.mjs
function createFetcher({
  userAgent,
  oudeNamen = [],
  // eerdere namen van de bot: een verbod daarop blijft gelden
  minWachttijdMs = 2500,
  maxWachttijdMs = 2e4,
  timeoutMs = 1e4,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  now = () => Date.now()
} = {}) {
  if (!userAgent) throw new Error("userAgent is verplicht");
  const robots = /* @__PURE__ */ new Map();
  const laatste = /* @__PURE__ */ new Map();
  async function wacht(origin, pauze) {
    const vorige = laatste.get(origin);
    if (vorige != null) {
      const rest = vorige + pauze - now();
      if (rest > 0) await sleep(rest);
    }
  }
  async function robotsVoor(origin) {
    if (robots.has(origin)) return robots.get(origin);
    let uitkomst;
    try {
      const res = await fetchImpl(origin + "/robots.txt", {
        headers: { "user-agent": userAgent },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (res.ok) uitkomst = { groepen: parseRobots(await res.text()) };
      else if (res.status >= 400 && res.status < 500) uitkomst = { groepen: [] };
      else uitkomst = { onbereikbaar: true };
    } catch {
      uitkomst = { onbereikbaar: true };
    }
    laatste.set(origin, now());
    robots.set(origin, uitkomst);
    return uitkomst;
  }
  async function get(url, { etag, lastModified } = {}) {
    let u;
    try {
      u = new URL(url);
    } catch {
      return { status: 0, reden: "ongeldige-url" };
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { status: 0, reden: "ongeldige-url" };
    const rb = await robotsVoor(u.origin);
    if (rb.onbereikbaar) return { status: 0, reden: "robots-onbereikbaar" };
    if (![userAgent, ...oudeNamen].every((n) => isAllowed(rb.groepen, n, u.pathname + u.search))) return { status: 0, reden: "robots" };
    const cd = crawlDelay(rb.groepen, userAgent);
    const pauze = Math.max(minWachttijdMs, cd != null ? cd * 1e3 : 0);
    if (pauze > maxWachttijdMs) return { status: 0, reden: "crawl-delay" };
    await wacht(u.origin, pauze);
    const headers = {
      "user-agent": userAgent,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "nl,en;q=0.8"
    };
    if (etag) headers["if-none-match"] = etag;
    if (lastModified) headers["if-modified-since"] = lastModified;
    let res;
    try {
      res = await fetchImpl(u.href, { headers, redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      laatste.set(u.origin, now());
      return { status: 0, reden: "netwerk" };
    }
    laatste.set(u.origin, now());
    if (res.status === 304) return { status: 304 };
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return { status: res.status, reden: "geweigerd", retryAfter: res.headers.get("retry-after") };
    }
    if (!res.ok) return { status: res.status, reden: "http" };
    const soort = res.headers.get("content-type") || "";
    if (soort && !/html|xml/i.test(soort)) return { status: res.status, reden: "geen-html" };
    const html = await res.text();
    if (html.length > 3e6) return { status: res.status, reden: "te-groot" };
    return {
      status: 200,
      html,
      url: res.url || u.href,
      etag: res.headers.get("etag"),
      lastModified: res.headers.get("last-modified")
    };
  }
  return { get };
}

// src/run.mjs
import * as cheerio2 from "cheerio";

// src/extract.mjs
import * as cheerio from "cheerio";
var WOONTYPES = /* @__PURE__ */ new Set(["Apartment", "House", "SingleFamilyResidence", "Residence", "Accommodation", "Room", "RealEstateListing", "Product", "ApartmentComplex"]);
var PRIJS = /€\s*\d[\d.,]*/;
var OVERSLAAN = /^(script|style|noscript|svg|template|head)$/;
function tekstVan(el) {
  const delen = [];
  (function loop(n) {
    if (n.type === "text") delen.push(n.data);
    else if (n.type === "tag" && !OVERSLAAN.test(n.name)) {
      for (const c of n.children || []) loop(c);
      delen.push(" ");
    }
  })(el);
  return delen.join(" ").replace(/\s+/g, " ").trim();
}
function absoluut(href, basis) {
  if (!href || /^(#|javascript:|mailto:|tel:)/i.test(href.trim())) return null;
  try {
    return new URL(href, basis).href;
  } catch {
    return null;
  }
}
function metSelectors($, basis, sel) {
  const uit2 = [];
  $(sel.item).each((_, el) => {
    const $el = $(el);
    const kies = (s) => s ? tekstVan($el.find(s).get(0) || { type: "text", data: "" }) : "";
    const $link = sel.link ? $el.find(sel.link).first() : $el.is("a[href]") ? $el : $el.find("a[href]").first();
    const url = absoluut($link.attr("href"), basis);
    if (!url) return;
    uit2.push({
      url,
      titel: kies(sel.titel) || tekstVan($link.get(0)),
      prijsTekst: kies(sel.prijs),
      oppervlakTekst: kies(sel.oppervlak),
      kamersTekst: kies(sel.kamers),
      stad: kies(sel.stad),
      tekst: tekstVan(el)
    });
  });
  return uit2;
}
function verzamelLd(n, uit2, diepte = 0) {
  if (!n || diepte > 8) return;
  if (Array.isArray(n)) {
    for (const x of n) verzamelLd(x, uit2, diepte + 1);
    return;
  }
  if (typeof n !== "object") return;
  for (const k of ["@graph", "itemListElement", "mainEntity"]) if (n[k]) verzamelLd(n[k], uit2, diepte + 1);
  if (n.item && typeof n.item === "object") verzamelLd(n.item, uit2, diepte + 1);
  if (n.itemOffered && typeof n.itemOffered === "object") {
    const io = { ...n.itemOffered };
    if (!io.offers) io.offers = { price: n.price };
    if (!io.url) io.url = n.url;
    verzamelLd(io, uit2, diepte + 1);
  }
  const types = [].concat(n["@type"] || []).map(String);
  if (types.some((t) => WOONTYPES.has(t))) uit2.push(n);
}
var getal = (v) => {
  if (v == null) return null;
  if (typeof v === "object") return getal(v.value ?? v.price);
  const n = Number(String(v).replace(/[^\d.,]/g, "").replace(/[.,]\d{2}$/, "").replace(/[.,]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};
function uitJsonLd($, basis) {
  const knopen = [];
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      verzamelLd(JSON.parse($(s).contents().text()), knopen);
    } catch {
    }
  });
  const uit2 = [];
  for (const n of knopen) {
    const url = absoluut(n.url || n["@id"], basis);
    const aanbod = Array.isArray(n.offers) ? n.offers[0] : n.offers;
    const huur = getal(aanbod && (aanbod.price ?? aanbod.priceSpecification)) ?? getal(n.price);
    if (!url || !huur) continue;
    const adres = n.address && typeof n.address === "object" ? n.address : {};
    uit2.push({
      url,
      huur,
      titel: n.name || adres.streetAddress || "",
      stad: adres.addressLocality || "",
      postcode: adres.postalCode || "",
      m2: getal(n.floorSize),
      kamers: getal(n.numberOfRooms) ?? (getal(n.numberOfBedrooms) != null ? getal(n.numberOfBedrooms) + 1 : null),
      tekst: [n.name, typeof n.address === "string" ? n.address : "", n.description ? String(n.description).slice(0, 300) : ""].join(" ")
    });
  }
  return uit2;
}
function uitKaarten($, basis) {
  const host = new URL(basis).host;
  const uit2 = [];
  $("body *").each((_, el) => {
    if (el.type !== "tag" || OVERSLAAN.test(el.name)) return;
    const kort = $(el).text();
    if (kort.length > 60 || !PRIJS.test(kort.replace(/\s+/g, " "))) return;
    if ($(el).closest("nav,header,footer,aside,form").length) return;
    let kaart = el;
    let gevonden = null;
    for (let i = 0; i < 7 && kaart && kaart.type === "tag" && kaart.name !== "body"; i++, kaart = kaart.parent) {
      const $k2 = $(kaart);
      if ($k2.is("a[href]") || $k2.find("a[href]").length) {
        gevonden = kaart;
        break;
      }
    }
    if (!gevonden) return;
    const $k = $(gevonden);
    const tekst = tekstVan(gevonden);
    const links = $k.is("a[href]") ? $k : $k.find("a[href]");
    if (tekst.length > 1500 || links.length > 12) return;
    if (!$k.find("h1,h2,h3,h4,h5").length && !/\d\s*m\s?(?:²|2)|kamer|room/i.test(tekst)) return;
    const $kop = $k.find("h1,h2,h3,h4,h5,[class*=title],[class*=titel],[class*=address],[class*=adres],[class*=street],[class*=straat]").first();
    let $link = $kop.find("a[href]").first();
    if (!$link.length) $link = $kop.closest("a[href]");
    if (!$link.length) $link = links.filter((_2, a) => !!absoluut($(a).attr("href"), basis)).first();
    const url = absoluut($link.attr("href"), basis);
    if (!url) return;
    try {
      if (new URL(url).host !== host) return;
    } catch {
      return;
    }
    const titel = ($kop.length ? tekstVan($kop.get(0)) : "") || $link.attr("title") || tekstVan($link.get(0)) || $k.find("img[alt]").attr("alt") || "";
    uit2.push({ url, titel: titel.replace(PRIJS, "").trim(), tekst });
  });
  return uit2;
}
function uitLinkgroepen($, basis) {
  const b2 = new URL(basis);
  const basisPad = b2.pathname.replace(/\/$/, "");
  const groepen = /* @__PURE__ */ new Map();
  const padVan = (a) => {
    const url = absoluut($(a).attr("href"), basis);
    if (!url) return null;
    let u;
    try {
      u = new URL(url);
    } catch {
      return null;
    }
    if (u.host !== b2.host) return null;
    const pad = u.pathname.replace(/\/$/, "");
    if (!pad || pad === basisPad || /\.(jpe?g|png|webp|gif|pdf|svg)$/i.test(pad) || /\/(page|pagina|p)\/\d+$/i.test(pad)) return null;
    return { pad, url: u.origin + u.pathname + u.search };
  };
  $("a[href]").each((_, a) => {
    if ($(a).closest("nav,header,footer,aside").length) return;
    const p = padVan(a);
    if (!p) return;
    const voor = p.pad.split("/").slice(0, -1).join("/") || "/";
    if (!groepen.has(voor)) groepen.set(voor, /* @__PURE__ */ new Map());
    const g = groepen.get(voor);
    if (!g.has(p.pad) && g.size < 200) g.set(p.pad, { el: a, url: p.url });
  });
  const HEEFT_PRIJS = /€\s*\d|\d{3}(?:[.,]-)?\s*(?:p\/m|p\.m\.|per maand|\/\s?mnd|\/\s?maand)/i;
  let beste = [];
  for (const g of groepen.values()) {
    if (g.size < 3) continue;
    const aantalIn = (el) => {
      const s = /* @__PURE__ */ new Set();
      $(el).find("a[href]").each((_, a) => {
        const p = padVan(a);
        if (p && g.has(p.pad)) s.add(p.pad);
      });
      return s.size;
    };
    const kaarten = [];
    for (const { el, url } of g.values()) {
      let k = el;
      while (k.parent && k.parent.type === "tag" && k.parent.name !== "body" && k.parent.name !== "html" && aantalIn(k.parent) <= 1) k = k.parent;
      const tekst = tekstVan(k);
      if (tekst.length > 1500 || !HEEFT_PRIJS.test(tekst)) continue;
      const $k = $(k);
      const $kop = $k.find("h1,h2,h3,h4,h5,[class*=title],[class*=titel],[class*=address],[class*=adres],[class*=street],[class*=straat]").first();
      const voorPrijs = tekst.split(/€|\d{3}(?:[.,]-)?\s*p\/m/)[0].trim();
      const slug = decodeURIComponent(url.split("?")[0].split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ");
      const titel = ($kop.length ? tekstVan($kop.get(0)) : "") || $(el).attr("title") || (voorPrijs.length >= 5 && voorPrijs.length <= 110 ? voorPrijs : "") || $k.find("img[alt]").attr("alt") || slug;
      kaarten.push({ url, titel: titel.replace(PRIJS, "").trim(), tekst });
    }
    if (kaarten.length >= 3 && kaarten.length > beste.length) beste = kaarten;
  }
  return beste;
}
function extract(html, basisUrl, bron = {}) {
  const $ = cheerio.load(html);
  let methode = "geen";
  let ruw = [];
  if (bron.selectors && bron.selectors.item) {
    ruw = metSelectors($, basisUrl, bron.selectors);
    methode = "selectors";
  }
  if (!ruw.length) {
    ruw = uitJsonLd($, basisUrl);
    if (ruw.length) methode = "json-ld";
  }
  if (!ruw.length) {
    ruw = uitKaarten($, basisUrl);
    if (ruw.length) methode = "automatisch";
  }
  if (ruw.length < 3) {
    const groep = uitLinkgroepen($, basisUrl);
    if (groep.length > ruw.length) {
      ruw = groep;
      methode = "linkgroep";
    }
  }
  const gezien = /* @__PURE__ */ new Set();
  ruw = ruw.filter((r) => {
    const k = r.url.split("#")[0];
    if (gezien.has(k) || k === basisUrl.split("#")[0]) return false;
    gezien.add(k);
    return true;
  });
  return { methode: ruw.length ? methode : "geen", ruw };
}

// src/normalize.mjs
import { createHash } from "node:crypto";
var PLAATSEN = ["Nieuwerkerk aan den IJssel", "Ouderkerk aan de Amstel", "Capelle aan den IJssel", "Krimpen aan den IJssel", "Alphen aan den Rijn", "Berkel en Rodenrijs", "Koog aan de Zaan", "Roelofarendsveen", "Geertruidenberg", "Kootwijkerbroek", "Nieuw-Amsterdam", "'s-Gravenzande", "Bergen op Zoom", "Berkel-Enschot", "Hellevoetsluis", "Oud-Beijerland", "Raamsdonksveer", "Sint-Oedenrode", "Son en Breugel", "'s-Heerenberg", "Anna Paulowna", "Bergschenhoek", "Biddinghuizen", "Heerhugowaard", "Honselersdijk", "Lichtenvoorde", "Almere-Haven", "Badhoevedorp", "Bovenkarspel", "Duivendrecht", "Hilvarenbeek", "IJsselmuiden", "Klazienaveen", "Leidschendam", "Middelharnis", "Monnickendam", "Musselkanaal", "Nieuw-Vennep", "Scherpenzeel", "Valkenswaard", "Barendrecht", "Berg en Dal", "Bloemendaal", "Dedemsvaart", "Eelderwolde", "Grootebroek", "Haaksbergen", "Hoogerheide", "Hoogkarspel", "IJsselstein", "Julianadorp", "Kaatsheuvel", "Kraggenburg", "Kudelstaart", "Nieuwleusen", "Papendrecht", "Paterswolde", "Prinsenbeek", "Schoonebeek", "Spijkenisse", "Stadskanaal", "Steenbergen", "Swifterbant", "Vlaardingen", "Voorschoten", "Voorthuizen", "Vriezenveen", "Waddinxveen", "Westervoort", "Winterswijk", "Zevenbergen", "Zevenhuizen", "Zwijndrecht", "Amersfoort", "Amstelhoek", "Amstelveen", "Appingedam", "Assendelft", "Beekbergen", "Bodegraven", "Bunschoten", "Den Helder", "Diepenheim", "Doetinchem", "Driebergen", "Etten-Leur", "Gendringen", "Genemuiden", "Glanerbrug", "Hardenberg", "Harderwijk", "Heerenveen", "Hengevelde", "Hoenderloo", "Hoevelaken", "Kwintsheul", "Leeuwarden", "Leiderdorp", "Maastricht", "Middelburg", "Middelstum", "Muiderberg", "Nieuwegein", "Nistelrode", "Oegstgeest", "Oisterwijk", "Oosterbeek", "Oosterhout", "Poortugaal", "Ravenstein", "Ridderkerk", "Roosendaal", "Sassenheim", "Sliedrecht", "Spakenburg", "Steenderen", "Teteringen", "Valkenburg", "Varsseveld", "Veenendaal", "Vlissingen", "Vollenhove", "Wageningen", "Wateringen", "Wildervank", "Winschoten", "Wormerveer", "Woudenberg", "Zaltbommel", "Zoetermeer", "Zwanenburg", "Zwartsluis", "Amsterdam", "Apeldoorn", "Barneveld", "Beuningen", "Beverwijk", "Bilthoven", "Bleiswijk", "Breukelen", "Castricum", "Coevorden", "Culemborg", "Den Bosch", "Dordrecht", "Eindhoven", "Emmeloord", "Enkhuizen", "Giethoorn", "Gorinchem", "Groesbeek", "Groningen", "Halsteren", "Harlingen", "Heemskerk", "Heemstede", "Hilversum", "Hoofddorp", "Hoogeveen", "Hoogezand", "Hoogvliet", "Krommenie", "Landgraaf", "Landsmeer", "Maarheeze", "Maassluis", "Marknesse", "Medemblik", "Mijdrecht", "Naaldwijk", "Nieuwkoop", "Nijverdal", "Noordwijk", "Oldenzaal", "Panningen", "Pijnacker", "Purmerend", "Rotterdam", "Rozenburg", "Schijndel", "Staphorst", "Steenwijk", "Terneuzen", "Tubbergen", "Ulvenhout", "Veldhoven", "Vinkeveen", "Warnsveld", "Wassenaar", "Zandvoort", "Zierikzee", "Zuidbroek", "Zuidlaren", "Aalsmeer", "Bennekom", "Bernheze", "Breezand", "Brunssum", "Delfzijl", "Den Haag", "Denekamp", "Deventer", "Drachten", "Eibergen", "Enschede", "Franeker", "Garderen", "Harskamp", "Hillegom", "IJmuiden", "Kerkrade", "Lelystad", "Lunteren", "Maarssen", "Maasland", "Meerssen", "Nijmegen", "Nootdorp", "Nunspeet", "Oirschot", "Oostzaan", "Reeuwijk", "Rijswijk", "Rockanje", "Roermond", "Rosmalen", "Schiedam", "Ter Apel", "Tynaarlo", "Udenhout", "Ugchelen", "Uitgeest", "Uithoorn", "Volendam", "Voorburg", "Voorhout", "Waalwijk", "Wintelre", "Zaandijk", "Zeewolde", "Zevenaar", "Zuidhorn", "Abcoude", "Alkmaar", "Bathmen", "Berghem", "Blokker", "Borculo", "Boskoop", "Boxmeer", "Brielle", "Brummen", "Dalfsen", "De Bilt", "De Lier", "Dronten", "Eerbeek", "Elspeet", "Geldrop", "Gorssel", "Groenlo", "Haarlem", "Halfweg", "Heelsum", "Heerlen", "Helmond", "Hengelo", "Hierden", "Huissen", "Katwijk", "Leerdam", "Leusden", "Markelo", "Naarden", "Nijkerk", "Otterlo", "Rijssen", "Rucphen", "Schagen", "Sittard", "Someren", "Tegelen", "Tilburg", "Utrecht", "Vaassen", "Veendam", "Wierden", "Wijchen", "Woerden", "Wolvega", "Zaandam", "Zundert", "Zutphen", "Aalten", "Aduard", "Almelo", "Almere", "Arnhem", "Beilen", "Bemmel", "Bladel", "Borger", "Boxtel", "Bunnik", "Burgum", "Bussum", "Delden", "Deurne", "Diemen", "Dieren", "Dokkum", "Dongen", "Drunen", "Druten", "Duiven", "Eersel", "Elburg", "Ermelo", "Geleen", "Gennep", "Gieten", "Goirle", "Hattem", "Heerde", "Heesch", "Heiloo", "Holten", "Houten", "Huizen", "Kampen", "Leiden", "Lemmer", "Limmen", "Lochem", "Losser", "Malden", "Meppel", "Mierlo", "Nuenen", "Raalte", "Renkum", "Reusel", "Rheden", "Rhenen", "Ruurlo", "Tholen", "Twello", "Veghel", "Velsen", "Venray", "Vianen", "Vorden", "Waalre", "Winsum", "Wormer", "Zelhem", "Zwolle", "Assen", "Asten", "Baarn", "Bedum", "Breda", "Budel", "Cuijk", "Delft", "Didam", "Doorn", "Eelde", "Emmen", "Gilze", "Gouda", "Haren", "Heeze", "Heino", "Hoorn", "Hulst", "Joure", "Lisse", "Neede", "Ommen", "Peize", "Rhoon", "Rijen", "Roden", "Sneek", "Soest", "Vaals", "Venlo", "Vught", "Weert", "Weesp", "Wezep", "Wijhe", "Zeist", "Zwaag", "Edam", "Goes", "Norg", "Olst", "Tiel", "Uden", "Ulft", "Velp", "Wehl", "Wouw", "Ede", "Oss", "Urk"];
var ANDERS = { "'s-gravenhage": "Den Haag", "s-gravenhage": "Den Haag", "s gravenhage": "Den Haag", "the hague": "Den Haag", "'s-hertogenbosch": "Den Bosch", "s-hertogenbosch": "Den Bosch", "s hertogenbosch": "Den Bosch" };
var sleutel = (s) => String(s || "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
var OPNAAM = new Map(PLAATSEN.map((p) => [sleutel(p), p]));
for (const [k, v] of Object.entries(ANDERS)) OPNAAM.set(k, v);
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var PLAATS_RE = new RegExp("(?<![\\p{L}\\d-])(" + [...OPNAAM.keys()].sort((a, b2) => b2.length - a.length).map((k) => esc(k).replace(/[ -]/g, "[ -]")).join("|") + ")(?![\\p{L}\\d]|-[\\p{L}])", "giu");
function plaatsenIn(tekst) {
  const uit2 = [];
  for (const m of String(tekst || "").replace(/[’`]/g, "'").matchAll(PLAATS_RE)) {
    const naam = OPNAAM.get(sleutel(m[1]).replace(/-/g, " ")) || OPNAAM.get(sleutel(m[1]));
    if (naam) uit2.push(naam);
  }
  return uit2;
}
var netjes = (s) => s.split(/([ -])/).map((d) => /^(aan|op|en|den|de|het|ter|van|bij)$/i.test(d) ? d.toLowerCase() : d.charAt(0).toUpperCase() + d.slice(1).toLowerCase()).join("");
function bepaalStad({ titel = "", tekst = "", url = "", bronStad = "" } = {}) {
  let pad = "";
  try {
    pad = decodeURIComponent(new URL(url).pathname).toLowerCase();
  } catch {
  }
  const stukken = pad.split("/").filter(Boolean);
  for (const st of stukken) {
    const naam = OPNAAM.get(sleutel(st)) || OPNAAM.get(sleutel(st.replace(/-/g, " ")));
    if (naam) return naam;
  }
  const alles = titel + " " + tekst;
  const pc = alles.match(/\b\d{4}\s?[A-Z]{2}\b[\s,]+((?:[A-Z'][\p{L}'’-]+)(?:\s(?:aan|op|en|den|de|het|ter|bij)\s[\p{L}'’-]+|\s[A-Z][\p{L}'’-]+){0,3})/u);
  if (pc) {
    const bekend = plaatsenIn(pc[1])[0];
    if (bekend) return bekend;
    const eerste = pc[1].split(/\s(?=Appartement|Woning|Huis|Studio|Kamer|Te\b|Huur|Nieuw|Beschikbaar)/)[0].trim();
    if (eerste.length >= 3 && eerste.length <= 30) return eerste;
  }
  const inTitel = plaatsenIn(titel);
  if (inTitel.length) return inTitel[inTitel.length - 1];
  for (const st of stukken) {
    const m = st.match(/^([a-z'-]+?)-\d{4}[a-z]{2}-/);
    if (m) return OPNAAM.get(sleutel(m[1])) || OPNAAM.get(sleutel(m[1].replace(/-/g, " "))) || netjes(m[1].replace(/-/g, " "));
  }
  const inPad = plaatsenIn(stukken.join(" / ").replace(/-/g, " "));
  if (inPad.length) return inPad[0];
  const inTekst = plaatsenIn(tekst);
  if (inTekst.length) return inTekst[0];
  return bronStad || "";
}
function parsePrijs(tekst) {
  let eerste = null;
  for (const m of String(tekst || "").matchAll(/€\s*(\d[\d.,\s]*)/g)) {
    let s = m[1].replace(/\s/g, "").replace(/[.,]+$/, "");
    s = s.replace(/[.,]\d{2}$/, "");
    s = s.replace(/[.,]/g, "");
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) continue;
    if (eerste == null) eerste = n;
    if (n >= 150 && n <= 15e3) return n;
  }
  if (eerste == null) {
    const m = String(tekst || "").match(/(\d{1,2}[.,]\d{3}|\d{3,4})(?:[.,]-|,\d{2})?\s*(?:p\/m|p\.m\.|per maand|\/\s?mnd|\/\s?maand)/i);
    if (m) eerste = Number(m[1].replace(/[.,]/g, ""));
  }
  return eerste;
}
function nettoTitel(titel) {
  let t = String(titel || "").replace(/\s+/g, " ").trim();
  t = t.replace(/^(?:(?:nieuw|new|beschikbaar|available|te huur|for rent|top|tip)\b[\s\-–:|!]*)+/i, "");
  t = t.replace(/^(?:appartement|apartment|woning|woonhuis|huis|studio|kamer|bovenwoning|benedenwoning|maisonnette)\s+(?:te huur\s+)?(?=\S.{3})/i, "");
  t = t.replace(/^(?:per:?\s*)?(?:direct\b|\d{1,2}[\s\-\/][a-z0-9]+[\s\-\/]\d{2,4})\s*/i, "");
  const knip = t.search(/\s(?:[-–|]\s)?(?:€|Soort object|Woonoppervlakte|Servicekosten|Huurprijs|per maand|p\/m|\d{1,4}\s?m(?:²|2)\b|\d{1,2}\s?(?:slaap)?kamers?\b)/i);
  if (knip >= 5) t = t.slice(0, knip);
  return t.replace(/[\s\-–|,]+$/, "").trim();
}
function parseOppervlak(tekst) {
  const m = String(tekst || "").match(/(\d{1,4})(?:[.,]\d+)?\s*m\s?(?:²|2|\^2)(?![\d])/i);
  return m ? Number(m[1]) : null;
}
function parseKamers(tekst) {
  const t = String(tekst || "");
  const k = t.match(/(\d{1,2})\s*[- ]?\s*(?:kamers?\b|kamer(?=[a-z])|rooms?\b)/i);
  if (k) return Number(k[1]);
  const s = t.match(/(\d{1,2})\s*(?:slaapkamers?|bedrooms?)\b/i);
  return s ? Number(s[1]) + 1 : null;
}
function bepaalType(tekst) {
  const t = String(tekst || "").toLowerCase();
  if (/\bstudio\b/.test(t)) return "Studio";
  if (/\b(kamer te huur|studentenkamer|room for rent)\b/.test(t) || /^kamer\b/.test(t) || /(?<![\d-]\s?)\bkamer\b(?!\s?-?appartement)/.test(t)) return "Kamer";
  if (/\b(appartement|apartment|flat|bovenwoning|benedenwoning|maisonnette|penthouse)\b/.test(t) || /\d\s*-?\s*kamerappartement/.test(t)) return "Appartement";
  if (/\b(woonhuis|eengezinswoning|tussenwoning|hoekwoning|villa|house|huis)\b/.test(t)) return "Huis";
  return "Appartement";
}
function bepaalOplevering(tekst) {
  const t = String(tekst || "").toLowerCase();
  if (/gemeubileerd|furnished/.test(t) && !/ongemeubileerd|unfurnished/.test(t)) return "Gemeubileerd";
  if (/gestoffeerd|upholstered/.test(t)) return "Gestoffeerd";
  if (/\bkaal\b|ongemeubileerd|unfurnished|\bshell\b/.test(t)) return "Kaal";
  return "";
}
function canonieleUrl(url) {
  const u = new URL(url);
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) {
    if (/^(utm_|fbclid|gclid|ref$|source$)/i.test(k)) u.searchParams.delete(k);
  }
  return u.href;
}
function idVoor(url) {
  return createHash("sha1").update(canonieleUrl(url)).digest("hex").slice(0, 16);
}
var schoon = (s, max) => String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
function normaliseer(ruw, bron) {
  if (!ruw || !ruw.url) return null;
  let url;
  try {
    url = canonieleUrl(ruw.url);
  } catch {
    return null;
  }
  const alles = [ruw.titel, ruw.tekst].filter(Boolean).join(" ");
  const huur = ruw.huur != null ? Math.round(Number(ruw.huur)) : parsePrijs(ruw.prijsTekst || alles);
  if (!huur || huur < 150 || huur > 15e3) return null;
  let pad = "";
  try {
    pad = decodeURIComponent(new URL(url).pathname).toLowerCase();
  } catch {
    return null;
  }
  if (/\/(diensten|investeren|verhuren|mijn-woning-verhuren|aankoop|verkoop|verkopen|contact|over-ons|nieuws|blog|vacatures|bedrijfsaanbod|bedrijfsruimte|huurders)(\/|$)/.test(pad)) return null;
  let titel = schoon(nettoTitel(ruw.titel) || ruw.titel, 120);
  if (!titel || /^(bekijk|lees meer|meer info|meer informatie|details|klik hier)\b/i.test(titel)) {
    const slug = (pad.split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ").replace(/\b[0-9a-f]{16,}\b/g, "").trim();
    titel = schoon(slug.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()), 120);
  }
  if (!titel || /^(ons|onze|hulp nodig|bereken|waarom|over ons|welkom)\b/i.test(titel)) return null;
  if (/\b(verhuurd|verkocht|onder optie|bezichtiging vol|rented|under option)\b/i.test(alles)) return null;
  const postcode = (alles.match(/\b(\d{4})\s?([A-Z]{2})\b/) || [])[0] || ruw.postcode || "";
  return {
    id: idVoor(url),
    url,
    titel,
    stad: schoon(ruw.stad, 60) || bepaalStad({ titel: ruw.titel || "", tekst: ruw.tekst || "", url, bronStad: bron.stad || "" }),
    wijk: schoon(ruw.wijk, 60),
    postcode: schoon(postcode, 7),
    huur,
    m2: ruw.m2 != null ? Math.round(Number(ruw.m2)) || null : parseOppervlak(ruw.oppervlakTekst || alles),
    kamers: ruw.kamers != null ? Math.round(Number(ruw.kamers)) || null : parseKamers(ruw.kamersTekst || alles),
    type: bepaalType((ruw.titel || titel) + " " + url),
    oplevering: bepaalOplevering(alles),
    bron: bron.naam
  };
}

// src/run.mjs
var legeStaat = () => ({ woningen: {}, bronnen: {}, bijgewerkt: null });
var UUR = 36e5;
var HREF_STERK = /(huuraanbod|huurwoning|woningaanbod|te-huur|tehuur|for-rent|rentals?\b|huur-aanbod|aanbod\/huur|huren)/i;
var HREF_ZWAK = /(aanbod|woningen|huur|properties|listings|objecten|zoeken|search)/i;
var TEKST_GOED = /(huuraanbod|huurwoningen|woningaanbod|te huur|aanbod|woningen|for rent|rentals|ik zoek|huren|find a home|properties)/i;
var NIET = /(verhuren|verhuur-uw|uw-woning|aanmelden|inschrijven|contact|over-ons|about|nieuws|news|blog|koop|kopen|verkoop|taxatie|vacature|login|inloggen|privacy|voorwaarden|faq|beheer|hypothe|\.(pdf|jpg|png|zip)$|^mailto:|^tel:)/i;
function aanbodLinks(html, basis) {
  const $ = cheerio2.load(html);
  const host = new URL(basis).host;
  const score = /* @__PURE__ */ new Map();
  $("a[href]").each((_, a) => {
    const href = String($(a).attr("href") || "").trim();
    const tekst = $(a).text().replace(/\s+/g, " ").trim().slice(0, 80);
    if (!href || href.startsWith("#") || NIET.test(href) || NIET.test(tekst)) return;
    let u;
    try {
      u = new URL(href, basis);
    } catch {
      return;
    }
    if (u.host !== host || u.pathname.split("/").filter(Boolean).length > 3) return;
    const pad = u.pathname + u.search;
    let s = 0;
    if (HREF_STERK.test(pad)) s += 3;
    else if (HREF_ZWAK.test(pad)) s += 1;
    if (TEKST_GOED.test(tekst)) s += 2;
    if (s < 2) return;
    let sleutel2;
    try {
      sleutel2 = canonieleUrl(u.href);
    } catch {
      return;
    }
    if (sleutel2 === canonieleUrl(basis)) return;
    score.set(sleutel2, Math.max(score.get(sleutel2) || 0, s));
  });
  return [...score.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, 3).map(([u]) => u);
}
async function runScrape({ bronnen, opslag: opslag2, fetcher: fetcher2, budgetMs = 22e3, bewaarDagen = 14, maxWoningen = 5e3, gelijktijdig = 1, minBronIntervalMs = 0, now = () => Date.now(), opNul = null }) {
  const start = now();
  const staat2 = await opslag2.laad() || legeStaat();
  staat2.woningen ||= {};
  staat2.bronnen ||= {};
  const nieuw = [];
  const verslag = [];
  const volgorde = new Map(bronnen.map((b2, i) => [b2.naam, i]));
  function slaOp(bron, info, ruw, teller) {
    for (const r of ruw) {
      const w = normaliseer(r, bron);
      if (!w) continue;
      teller.gevonden++;
      const bestaand = staat2.woningen[w.id];
      const nu2 = new Date(now()).toISOString();
      if (bestaand) {
        staat2.woningen[w.id] = { ...bestaand, ...w, eerstGezien: bestaand.eerstGezien, laatstGezien: nu2 };
      } else {
        staat2.woningen[w.id] = { ...w, eerstGezien: nu2, laatstGezien: nu2, melden: info.basis === true };
        nieuw.push(staat2.woningen[w.id]);
        teller.nieuw++;
      }
    }
  }
  const telBruikbaar = (ruw, bron) => ruw.reduce((n, r) => n + (normaliseer(r, bron) ? 1 : 0), 0);
  function geweigerd(info, res) {
    const sec = Number(res.retryAfter);
    info.pauzeTot = now() + (Number.isFinite(sec) && sec > 0 ? Math.min(sec * 1e3, 24 * UUR) : 6 * UUR);
  }
  async function meldNul(bron, url, html, extra) {
    if (opNul) {
      try {
        await opNul(bron, url, html, extra);
      } catch {
      }
    }
  }
  async function ontdek(bron, info, teller) {
    let res = await fetcher2.get(bron.start);
    if (res.reden === "robots-onbereikbaar") {
      const u = new URL(bron.start);
      u.hostname = u.hostname.startsWith("www.") ? u.hostname.slice(4) : "www." + u.hostname;
      const r = await fetcher2.get(u.href);
      if (r.status === 200) res = r;
    }
    if (res.status !== 200) {
      if (res.reden === "geweigerd") geweigerd(info, res);
      return res.reden || "fout";
    }
    const basis = res.url || bron.start;
    let beste = { url: basis, uit: extract(res.html, basis, bron) };
    let besteAantal = telBruikbaar(beste.uit.ruw, bron);
    for (const link of aanbodLinks(res.html, basis)) {
      const r = await fetcher2.get(link);
      if (r.status !== 200) continue;
      const uit2 = extract(r.html, r.url || link, bron);
      const n = telBruikbaar(uit2.ruw, bron);
      if (n > besteAantal) {
        beste = { url: r.url || link, uit: uit2 };
        besteAantal = n;
      }
    }
    if (besteAantal < 1) {
      await meldNul(bron, basis, res.html, { methode: "ontdekken", kaarten: 0, geprobeerd: aanbodLinks(res.html, basis) });
      return "geen-aanbod-gevonden";
    }
    info.gevondenUrl = beste.url;
    info.nulRondes = 0;
    teller.methode = beste.uit.methode;
    slaOp(bron, info, beste.uit.ruw, teller);
    return "ok";
  }
  async function doeBron(bron) {
    const info = staat2.bronnen[bron.naam] ||= { paginas: {} };
    info.paginas ||= {};
    if (info.pauzeTot && info.pauzeTot > now()) return verslag.push({ bron: bron.naam, status: "gepauzeerd", tot: new Date(info.pauzeTot).toISOString() });
    if (minBronIntervalMs && info.laatst && now() - info.laatst < minBronIntervalMs) return;
    const teller = { gevonden: 0, nieuw: 0, methode: "" };
    let status2 = "ok";
    let urls = Array.isArray(bron.urls) && bron.urls.length ? bron.urls : null;
    if (!urls && info.gevondenUrl && (info.nulRondes || 0) < 30) urls = [info.gevondenUrl];
    if (!urls) {
      if (info.ontdekNa && info.ontdekNa > now()) return verslag.push({ bron: bron.naam, status: info.status || "geen-aanbod-gevonden", gevonden: 0, nieuw: 0 });
      delete info.gevondenUrl;
      status2 = await ontdek(bron, info, teller);
    } else {
      for (const url of urls) {
        if (now() - start > budgetMs) break;
        const pagina = info.paginas[url] ||= {};
        const res = await fetcher2.get(url, { etag: pagina.etag, lastModified: pagina.lastModified });
        if (res.status === 304) {
          status2 = "ongewijzigd";
          continue;
        }
        if (res.status !== 200) {
          status2 = res.reden || "fout";
          if (res.reden === "geweigerd") geweigerd(info, res);
          break;
        }
        pagina.etag = res.etag || null;
        pagina.lastModified = res.lastModified || null;
        const { methode, ruw } = extract(res.html, res.url || url, bron);
        teller.methode = methode;
        const voor = teller.gevonden;
        slaOp(bron, info, ruw, teller);
        if (status2 === "ok" && !ruw.length) status2 = "niets-herkend";
        if (teller.gevonden === voor) await meldNul(bron, url, res.html, { methode, kaarten: ruw.length, voorbeeld: ruw.slice(0, 5) });
      }
      if (status2 === "ok" || status2 === "niets-herkend") info.nulRondes = teller.gevonden ? 0 : (info.nulRondes || 0) + 1;
    }
    const raak = status2 === "ok" || status2 === "ongewijzigd";
    if (raak) {
      delete info.missers;
      delete info.ontdekNa;
    } else if (!info.gevondenUrl && !(Array.isArray(bron.urls) && bron.urls.length)) {
      info.missers = (info.missers || 0) + 1;
      info.ontdekNa = now() + [6, 24, 72, 168][Math.min(info.missers, 4) - 1] * UUR;
    }
    if ((status2 === "ok" || status2 === "ongewijzigd") && (teller.gevonden > 0 || info.basis)) info.basis = true;
    info.laatst = now();
    info.status = status2;
    if (status2 !== "ongewijzigd") info.gevonden = teller.gevonden;
    if (teller.methode) info.methode = teller.methode;
    verslag.push({ bron: bron.naam, status: status2, methode: teller.methode, gevonden: teller.gevonden, nieuw: teller.nieuw });
  }
  const rij = bronnen.filter((b2) => b2.actief && b2.naam && (Array.isArray(b2.urls) && b2.urls.length || b2.start));
  const levert = (b2) => (staat2.bronnen[b2.naam] || {}).basis ? 0 : 1;
  rij.sort((a, b2) => levert(a) - levert(b2) || ((staat2.bronnen[a.naam] || {}).laatst || 0) - ((staat2.bronnen[b2.naam] || {}).laatst || 0));
  async function werker() {
    while (rij.length) {
      const bron = rij.shift();
      if (now() - start > budgetMs) {
        verslag.push({ bron: bron.naam, status: "volgende-ronde" });
        continue;
      }
      try {
        await doeBron(bron);
      } catch (e) {
        verslag.push({ bron: bron.naam, status: "fout", fout: String(e && e.message ? e.message : e) });
      }
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(gelijktijdig, rij.length || 1)) }, werker));
  verslag.sort((a, b2) => (volgorde.get(a.bron) ?? 0) - (volgorde.get(b2.bron) ?? 0));
  const grens = now() - bewaarDagen * 24 * UUR;
  for (const [id, w] of Object.entries(staat2.woningen)) {
    if (new Date(w.laatstGezien).getTime() < grens) delete staat2.woningen[id];
  }
  const ids = Object.keys(staat2.woningen);
  if (ids.length > maxWoningen) {
    ids.sort((a, b2) => staat2.woningen[a].laatstGezien.localeCompare(staat2.woningen[b2].laatstGezien));
    for (const id of ids.slice(0, ids.length - maxWoningen)) delete staat2.woningen[id];
  }
  staat2.bijgewerkt = new Date(now()).toISOString();
  await opslag2.bewaar(staat2);
  return { nieuw, verslag, totaal: Object.keys(staat2.woningen).length, duurMs: now() - start };
}

// src/opslag.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
function bestandOpslag(pad) {
  return {
    async laad() {
      try {
        return JSON.parse(await readFile(pad, "utf8"));
      } catch {
        return null;
      }
    },
    async bewaar(s) {
      await mkdir(dirname(pad), { recursive: true });
      await writeFile(pad, JSON.stringify(s, null, 2));
    }
  };
}

// scrape.mjs
var env = process.env;
var site = env.SITE_URL || "";
var fetcher = createFetcher({ userAgent: `WoningaBot/0.3 (huurwoning-alerts; +${site}#bot)`, oudeNamen: ["VooraanBot"], minWachttijdMs: instellingen.minWachttijdMs ?? 2500, timeoutMs: 15e3 });
var opslag = bestandOpslag("data/staat.json");
var uit = await runScrape({ bronnen: bronnen_default, opslag, fetcher, budgetMs: Number(env.BUDGET_MS || 42e4), bewaarDagen: instellingen.bewaarDagen ?? 14, maxWoningen: instellingen.maxWoningen ?? 2e4, gelijktijdig: instellingen.gelijktijdig ?? 12 });
var staat = await opslag.laad();
var nu = Date.now();
var vers = (w) => nu - new Date(w.laatstGezien).getTime() < 36 * 3600 * 1e3;
var woningen = Object.values(staat.woningen).filter(vers).map((w) => ({ id: w.id, titel: w.titel, stad: w.stad || "", type: w.type || "", huur: w.huur, m2: w.m2 || null, kamers: w.kamers || null, bron: w.bron, url: w.url, eerstGezien: w.eerstGezien, melden: w.melden !== false })).sort((a, b2) => a.eerstGezien < b2.eerstGezien ? 1 : -1);
var perBron = {};
for (const w of woningen) perBron[w.bron] = (perBron[w.bron] || 0) + 1;
var status = Object.fromEntries(uit.verslag.map((v) => [v.bron, v.status]));
var lijst = bronnen_default.map((b2) => ({ naam: b2.naam, aantal: perBron[b2.naam] || 0, status: status[b2.naam] || "" }));
var leesbaar = bronnen_default.filter((b2) => ["ok", "ongewijzigd", "geen-aanbod-gevonden", "niets-herkend"].includes((staat.bronnen[b2.naam] || {}).status)).length;
mkdirSync("data", { recursive: true });
writeFileSync("data/woningen.json", JSON.stringify({ bijgewerkt: new Date(nu).toISOString(), gescand: leesbaar, leveren: lijst.filter((b2) => b2.aantal > 0).length, bronnen: lijst, woningen }));
console.log(`${uit.nieuw.length} nieuw, ${woningen.length} woningen online, ${lijst.filter((b2) => b2.aantal > 0).length}/${bronnen_default.length} bronnen leveren, ${Math.round(uit.duurMs / 1e3)} s`);
for (const v of uit.verslag) if (v.status !== "ok") console.log(`  ${v.bron}: ${v.status}`);
