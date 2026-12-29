// scrape.mjs
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// bronnen.mjs
var instellingen = {
  minWachttijdMs: 2500,
  // minimale pauze tussen twee verzoeken aan dezelfde site
  minBronIntervalSec: 50,
  // een bron niet vaker dan dit bezoeken
  gelijktijdig: 40,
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
  { naam: "Rotsvast", urls: ["https://www.rotsvast.nl/huren/"], actief: true },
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
  b("Het Stadshuis", "https://www.hetstadshuis.nl/", { stad: "Amsterdam" }),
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
  b("ohlenbusch.nl", "https://www.ohlenbusch.nl/"),
  b("owenfield.nl", "https://www.owenfield.nl/"),
  b("parree.nl", "https://www.parree.nl/"),
  b("poelwijck-sweers.nl", "https://www.poelwijck-sweers.nl/"),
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
  b("woltjer.nl", "https://www.woltjer.nl/"),
  // Grote verhuurders, corporaties met vrije sector, studenten- en tijdelijke woningen
  b("Vesteda", "https://www.vesteda.com/nl"),
  b("Heimstaden", "https://heimstaden.com/nl/"),
  b("Holland2Stay", "https://www.holland2stay.com/"),
  b("REBO Huurwoning", "https://rebohuurwoning.nl/"),
  b("Woonzorg Nederland", "https://www.woonzorg.nl/"),
  b("BeHousing", "https://www.behousing.nl/"),
  b("Domica", "https://domica.nl/"),
  b("HousingXL", "https://www.housingxl.nl/"),
  b("HousingNet", "https://www.housingnet.nl/"),
  b("Actys Wonen", "https://www.actyswonen.nl/"),
  b("Ravel Residence", "https://www.ravelresidence.nl/"),
  b("Ad Hoc", "https://www.adhocbeheer.nl/"),
  b("Villex", "https://www.villex.nl/"),
  b("Ymere", "https://www.ymere.nl/"),
  b("Rochdale", "https://www.rochdale.nl/"),
  b("De Key", "https://www.dekey.nl/"),
  b("De Alliantie", "https://www.de-alliantie.nl/"),
  b("Woonin", "https://www.woonin.nl/"),
  b("Bo-Ex", "https://www.boex.nl/"),
  b("SSW", "https://www.ssw.nl/"),
  b("Haag Wonen", "https://www.haagwonen.nl/"),
  b("Vidomes", "https://www.vidomes.nl/"),
  b("Arcade", "https://www.arcadewonen.nl/"),
  b("Woonbron", "https://www.woonbron.nl/"),
  b("Hef Wonen", "https://www.hefwonen.nl/"),
  b("Maasdelta", "https://www.maasdelta.nl/"),
  b("Woonbedrijf", "https://www.woonbedrijf.com/"),
  b("Trudo", "https://www.trudo.nl/"),
  b("Wooninc", "https://www.wooninc.nl/"),
  b("Thuis", "https://www.mijn-thuis.nl/"),
  b("Tiwos", "https://www.tiwos.nl/"),
  b("TBV Wonen", "https://www.tbvwonen.nl/"),
  b("Casade", "https://www.casade.nl/"),
  b("Alwel", "https://www.alwel.nl/"),
  b("BrabantWonen", "https://www.brabantwonen.nl/"),
  b("Mooiland", "https://www.mooiland.nl/"),
  b("De Huismeesters", "https://www.huismeesters.nl/"),
  b("Elkien", "https://www.elkien.nl/"),
  b("Accolade", "https://www.accolade.nl/"),
  b("deltaWonen", "https://www.deltawonen.nl/"),
  b("SWZ", "https://www.swz.nl/"),
  b("Openbaar Belang", "https://www.openbaarbelang.nl/"),
  b("Domijn", "https://www.domijn.nl/"),
  b("De Woonplaats", "https://www.dewoonplaats.nl/"),
  b("Ons Huis", "https://www.onshuis.com/"),
  b("Welbions", "https://www.welbions.nl/"),
  b("Vivare", "https://www.vivare.nl/"),
  b("Servatius", "https://www.servatius.nl/"),
  b("Maasvallei", "https://www.maasvallei.nl/"),
  b("Wonen Limburg", "https://www.wonenlimburg.nl/"),
  b("HEEMwonen", "https://www.heemwonen.nl/"),
  b("Weller", "https://www.weller.nl/"),
  b("ZOwonen", "https://www.zowonen.com/"),
  b("Antares", "https://www.antares.nl/"),
  b("Woonwenz", "https://www.woonwenz.nl/"),
  b("Wonen Zuid", "https://www.wonenzuid.nl/"),
  b("Xior", "https://www.xiorstudenthousing.eu/"),
  b("Wooniezie", "https://www.wooniezie.nl/"),
  b("Klik voor Wonen", "https://www.klikvoorwonen.nl/"),
  b("Thuis in Limburg", "https://www.thuisinlimburg.nl/"),
  b("Elan Wonen", "https://www.elanwonen.nl/"),
  b("Pr\xE9 Wonen", "https://www.prewonen.nl/"),
  b("Parteon", "https://www.parteon.nl/"),
  b("Intermaris", "https://www.intermaris.nl/"),
  b("Woonwaard", "https://www.woonwaard.nl/"),
  b("Rijnhart Wonen", "https://www.rijnhartwonen.nl/"),
  b("Woonkwartier", "https://www.woonkwartier.nl/"),
  b("Area", "https://www.area-wonen.nl/"),
  b("Actium", "https://www.actiumwonen.nl/"),
  b("Mijande Wonen", "https://www.mijande.nl/"),
  b("Woonvisie", "https://www.woonvisie.nl/"),
  b("Wonion", "https://www.wonion.nl/"),
  b("SOR", "https://www.sorwonen.nl/")
];

// src/robots.mjs
function sitemapsIn(text) {
  return [...String(text || "").matchAll(/^\s*sitemap\s*:\s*(\S+)/gim)].map((m) => m[1]).filter((u) => /^https?:/i.test(u)).slice(0, 10);
}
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
function groepVoor(groepen, userAgent2) {
  const token = String(userAgent2 || "").toLowerCase().split(/[\/\s]/)[0];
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
function isAllowed(groepen, userAgent2, padMetQuery) {
  const g = groepVoor(groepen, userAgent2);
  if (!g) return true;
  let beste = null;
  for (const r of g.regels) {
    if (!r.pad) continue;
    if (!patroon(r.pad).test(padMetQuery)) continue;
    if (!beste || r.pad.length > beste.pad.length || r.pad.length === beste.pad.length && r.allow) beste = r;
  }
  return beste ? beste.allow : true;
}
function crawlDelay(groepen, userAgent2) {
  const g = groepVoor(groepen, userAgent2);
  return g && g.delay != null ? g.delay : null;
}

// src/fetcher.mjs
var oorzaak = (e) => String(e && e.cause && (e.cause.code || e.cause.errors && e.cause.errors[0] && e.cause.errors[0].code) || e && e.name || "fout").slice(0, 60);
function createFetcher({
  userAgent: userAgent2,
  oudeNamen = [],
  // eerdere namen van de bot: een verbod daarop blijft gelden
  minWachttijdMs = 2500,
  maxWachttijdMs = 65e3,
  // vraagt een site om een langere pauze, dan slaan we hem over
  timeoutMs = 1e4,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  now = () => Date.now()
} = {}) {
  if (!userAgent2) throw new Error("userAgent is verplicht");
  const robots = /* @__PURE__ */ new Map();
  const laatste = /* @__PURE__ */ new Map();
  async function wacht(origin, pauze) {
    const vorige = laatste.get(origin);
    if (vorige != null) {
      const rest = vorige + pauze - now();
      if (rest > 0) await sleep(rest);
    }
  }
  async function robotsVoor(origin, poging = 1) {
    if (robots.has(origin)) return robots.get(origin);
    let uitkomst;
    try {
      const res = await fetchImpl(origin + "/robots.txt", {
        headers: { "user-agent": userAgent2 },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      if (res.ok) {
        const t = await res.text();
        uitkomst = { groepen: parseRobots(t), sitemaps: sitemapsIn(t) };
      } else if (res.status >= 400 && res.status < 500) uitkomst = { groepen: [] };
      else uitkomst = { onbereikbaar: true, detail: "http-" + res.status };
    } catch (e) {
      uitkomst = { onbereikbaar: true, detail: oorzaak(e) };
      if (poging === 1 && /Timeout|TIMEDOUT|EAI_AGAIN|ECONNRESET|SOCKET/i.test(uitkomst.detail)) {
        await sleep(5e3);
        return robotsVoor(origin, 2);
      }
    }
    laatste.set(origin, now());
    robots.set(origin, uitkomst);
    return uitkomst;
  }
  async function get(url, { etag, lastModified, xml = false } = {}) {
    let u;
    try {
      u = new URL(url);
    } catch {
      return { status: 0, reden: "ongeldige-url" };
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { status: 0, reden: "ongeldige-url" };
    const rb = await robotsVoor(u.origin);
    if (rb.onbereikbaar) return { status: 0, reden: "robots-onbereikbaar", detail: rb.detail };
    if (![userAgent2, ...oudeNamen].every((n) => isAllowed(rb.groepen, n, u.pathname + u.search))) return { status: 0, reden: "robots" };
    const cd = crawlDelay(rb.groepen, userAgent2);
    const pauze = Math.max(minWachttijdMs, cd != null ? cd * 1e3 : 0);
    if (pauze > maxWachttijdMs) return { status: 0, reden: "crawl-delay" };
    await wacht(u.origin, pauze);
    const headers = {
      "user-agent": userAgent2,
      accept: "text/html,application/xhtml+xml",
      "accept-language": "nl,en;q=0.8"
    };
    if (etag) headers["if-none-match"] = etag;
    if (lastModified) headers["if-modified-since"] = lastModified;
    let res;
    try {
      res = await fetchImpl(u.href, { headers, redirect: "follow", signal: AbortSignal.timeout(timeoutMs) });
    } catch (e) {
      laatste.set(u.origin, now());
      return { status: 0, reden: "netwerk", detail: oorzaak(e) };
    }
    laatste.set(u.origin, now());
    if (res.status === 304) return { status: 304 };
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return { status: res.status, reden: "geweigerd", retryAfter: res.headers.get("retry-after") };
    }
    if (!res.ok) return { status: res.status, reden: "http" };
    const soort = res.headers.get("content-type") || "";
    if (soort && !(xml ? /xml|text/i : /html|xml/i).test(soort)) return { status: res.status, reden: "geen-html" };
    const html = await res.text();
    if (html.length > (xml ? 12e6 : 4e6)) return { status: res.status, reden: "te-groot" };
    return {
      status: 200,
      html,
      url: res.url || u.href,
      etag: res.headers.get("etag"),
      lastModified: res.headers.get("last-modified")
    };
  }
  async function sitemaps(origin) {
    const rb = await robotsVoor(origin);
    return rb.sitemaps || [];
  }
  async function pauzeVoor(origin) {
    const rb = await robotsVoor(origin);
    const cd = rb.groepen ? crawlDelay(rb.groepen, userAgent2) : null;
    return Math.max(minWachttijdMs, cd != null ? cd * 1e3 : 0);
  }
  return { get, sitemaps, pauzeVoor };
}

// src/run.mjs
import * as cheerio3 from "cheerio";

// src/extract.mjs
import * as cheerio from "cheerio";

// src/filter.mjs
var ZAKELIJK_WOORD = /^(bog|bedrijfs[a-z]*|bedrijven[a-z]*|zakelijk[a-z]*|commerci[a-zë]*|commercial|kantoor(?!gracht|straat|weg|laan|plein|hof|kade)[a-z]*|kantoren|winkel(ruimten?|pand(en)?|units?)|winkels|horeca[a-z]*|praktijkruimten?|loods(en)?|opslag[a-z]*|garagebox(en)?|parkeer(plaats|plaatsen|plek|plekken|garage|ruimte)|parking|business|offices?|retail|storage|werkplaats|goodwill|inventaris|eetcaf[eé]|restaurant|cafetaria|snackbar|lunchroom|vergaderruimten?|werkplek(ken)?|flexplek(ken)?|coworking|kapsalon|sportschool|showroom|werkruimten?|muziekstudio|oefenruimte|makersplek|ligplaats|chalet|stacaravan|energielabel|keuring)$/;
var ZAKELIJK_TEKST = /\b(bedrijfs(ruimte|pand|hal|unit|object|verzamelgebouw)[a-z]*|kantoor(ruimte|pand|unit)[a-z]*|winkel(ruimte|pand|unit)[a-z]*|horeca(ruimte|pand)[a-z]*|praktijkruimte[a-z]*|garagebox(en)?|opslag(box|unit)[a-z]*|parkeerplaats te huur|office space|retail space|commercial space)\b|\b(excl\.?|exclusief|ex\.?|excluding|plus|\+)\s*(btw|vat)\b/i;
var WOON_TEKST = /\b(appartement(en)?|apartments?|woning|huurwoning|woonhuis|woonruimte|studio|kamers?|slaapkamers?|bedrooms?|rooms?|maisonnette|penthouse|villa|bovenwoning|benedenwoning|eengezinswoning)\b/i;
var JAARPRIJS = /€\s*\d[\d.,]*(?:\s*,?-)?\s*(?:-\s*)?(?:\/\s?(?:jr|jaar|year)\b|per (?:jaar|year|annum)|p\.\s?j\.)/i;
var KOOP_TEKST = /(?<![a-z])k\.\s?k\.(?![a-z])|\b(kosten koper|vrij op naam|vraagprijs|koopprijs|koopsom|te koop|for sale|bruto maandlast(en)?|maandlasten)\b|(?<![a-z])v\.\s?o\.\s?n\.(?![a-z])/i;
var HUUR_TEKST = /\b(huur|huurprijs|kale huur|per maand|p\/m|rent|per month|pcm)\b|p\.\s?m\.|\/\s?(mnd|maand|month)\b/i;
var KOOP_STUK = /^(koop|kopen|te-koop|koopwoning(en)?|koop-?aanbod|koopobjecten|for-sale|sale|buy|verkocht|verkoop)$/;
var PAGINA_STUK = /^(products?|producten|shop|webshop|winkelwagen|winkelmand|cart|checkout|hypothe(ek|ken|ekadvies|ekrente)|kosten|tarie(f|ven)|prijzen|prijslijst|pricing|acties?|actie-.*|aanbiedingen?|terms(-.*)?|voorwaarden|algemene-voorwaarden|privacy(-.*)?|forgot-password|wachtwoord-vergeten|login|inloggen|register|registreren|aanbod-zoeken|uitgebreid-zoeken.*|hostel|hostels|hotels?|verzekering(en)?|faq|veelgestelde-vragen|blogs?|nieuws|nieuwsbericht(en)?|persberichten?|news|wp-content|portfolio_category|category|categorie|tag|agenda|cursus(sen)?|training(en)?|vacatures?|team|medewerkers|over-ons|contact|diensten|verkoopmakelaar|aankoopmakelaar|verhuurmakelaar|makelaars|startersdeal|taxaties?|investeren|verhuren|mijn-woning-verhuren|aankoop|verkopen|huurders|verhuurders|services?|werkplekken|chalets?|stacaravans?|boten|boats|oplossingen|submit-.*|aanvraag-.*|energielabel|onze-wijken|wijken|buurten|complexen|voorraad|occasions?|neighbou?rhoods?|oproepen?)$/;
var OVERZICHT = /^(rooms?-overview|overview|overzicht|woningaanbod|aanbod|huuraanbod|huurwoningen|huurwoning|te-huur|woningen|properties|listings|rentals|for-rent|kamers|objecten)$/;
var STRAAT = /(straat|straatje|weg|laan|plein|kade|gracht|dijk|singel|plantsoen|steeg|dreef|hof|park|pad|baan|markt|boulevard|allee|wal|ring|burg|haven|donk|heuvel|erf)\b/i;
var BESTAND = /\.(jpe?g|png|webp|gif|svg|pdf|zip|docx?|xlsx?)$/i;
var PLATFORM = /(^|\.)(?:x\.com|(?:facebook|instagram|linkedin|twitter|youtube|tiktok|google|goo|wa|whatsapp|bit|linktr|funda|fundainbusiness|pararius|jaap|huislijn|kamernet|kamertje|kamer|kamerdirekt|kamerkampioen|directkamer|huurwoningen|huurwoningenvinden|huis-huren|housinganywhere|huurportaal|directwonen|domizo|woonza|flexestate|oranjewonen|nieuwbouw|rent|renthunter|findify|uprent|huurda|huurexpert|huurflits|huurmatcher|huurwoningbot|luntero|rentumo|rentmate|spotahome|uniplaces|nestpick|roomlala|roomster|trovit|mitula|nestoria|airbnb|booking|marktplaats|zoopla|woonbot|stekkies|rentbird|rentslam|huurstunt|rentola|woningnet|independer|abnamro|rabobank|ing|regiobank|snsbank|kvk|wikipedia|wixsite|business|yelp|telefoonboek|openingstijden|nvm|vbo|move)\.(?:com|nl|gl|me|ly|ee|eu|net|org|site))$/i;
var hostVan = (url) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\d?\./, "");
  } catch {
    return "";
  }
};
var opPlatform = (url) => PLATFORM.test(hostVan(url));
var kernHost = (h) => String(h || "").toLowerCase().replace(/^www\d?\./, "");
function zelfdeSite(a, b2) {
  const x = kernHost(a), y = kernHost(b2);
  return !!x && !!y && (x === y || x.endsWith("." + y) || y.endsWith("." + x));
}
var INFO = /\b(huurverhoging|huuraanpassing|toewijzen|toewijzing|spelregels|voorrangsregel|huur betalen|huurtoeslag|start verhuur|starten met|inschrijven|veelgestelde|woningdelen|huisgenoot|kamers met aandacht|algemene informatie)\b|^(wat is|hoe |wanneer|waarom)|^(vrije ?sector( ?huur(woningen)?)?|midden(huur|segment)( ?(huur|woningen))*|sociale huur(woningen)?|huurwoningen|appartementen)$/i;
var BUITEN = /(^|[\/ -])(bonaire|kralendijk|cura[cç]ao|willemstad cura|aruba|sint-maarten|st-maarten|kaya|caya|marbella|costa|algarve|italia|benaco|dubai|bali)([\/ -]|$)/i;
var ZOEKER = /\b(zoekt|zoek|op zoek naar|is looking for|looking for an?|gezocht|wanted)\b/i;
var MAAND_JAAR = /\b(?:jan|feb|maart|mrt|mar|apr|mei|may|jun|jul|aug|sep|okt|oct|nov|dec)[a-z]*\.?\s+(20\d\d)\b/i;
var NIEUWS = /\b(acquires?|acquired|buys [\d€£]|invests? in|investment|launches|to build|receives planning|verduurzaamd|persbericht|eerste paal|start bouw|wat verandert|huurgrenzen|huurbevriezing|huurverlaging|inkomensgrenzen)\b/i;
var GOKKEN = /\b(casino|free ?spins|gokkast|slots|bonus)\b|★/i;
var gokSite = (html) => (String(html || "").match(/\b(casino|free ?spins|gokkasten?|gokken|slots|wagering|sportweddenschap)/gi) || []).length >= 8;
function padStukken(url) {
  try {
    return decodeURIComponent(new URL(url).pathname).toLowerCase().split("/").filter(Boolean);
  } catch {
    return [];
  }
}
function zakelijkPad(url) {
  return padStukken(url).some((s) => s.split(/[^a-zë]+/).some((w) => ZAKELIJK_WOORD.test(w)));
}
function koopPad(url) {
  const st = padStukken(url);
  return st.some((s) => KOOP_STUK.test(s)) && !st.some((s) => /^(huur|huren|te-huur|rent|for-rent)$/.test(s));
}
function geenWoning({ url = "", titel = "", tekst: tekst2 = "", huur = null, m2 = null, type = "" }) {
  const st = padStukken(url);
  if (!st.length && !/[?&][a-z_]*id=/i.test(url)) return "geen-pagina";
  const laatste = st[st.length - 1] || "";
  if (opPlatform(url)) return "platform";
  if (BESTAND.test(laatste)) return "bestand";
  if (st.some((s) => PAGINA_STUK.test(s))) return "gewone-pagina";
  if (/^ik-huur\/(projecten|huur-|geldzaken)/.test(st.join("/"))) return "gewone-pagina";
  if (OVERZICHT.test(laatste) && !/\d{2,}/.test(String(url).split("?")[1] || "")) return "overzicht";
  const kop = String(titel || "").toLowerCase();
  if (st.length === 1 && !/\d/.test(laatste + kop) && !STRAAT.test(laatste.replace(/[-_]/g, " ")) && !STRAAT.test(kop)) return "gewone-pagina";
  if (zakelijkPad(url)) return "zakelijk";
  if (kop.split(/[^a-zë]+/).some((w) => ZAKELIJK_WOORD.test(w)) && !WOON_TEKST.test(kop)) return "zakelijk";
  if (koopPad(url) || /^(te koop|for sale|verkocht)\b/.test(kop)) return "koop";
  if (/(^|[-_])te[-_]koop([-_]|$)/.test(laatste) && !/huur|rent/.test(st.join("/"))) return "koop";
  if (/^student prices\b/.test(kop) || INFO.test(kop) || INFO.test(laatste.replace(/[-_]+/g, " "))) return "gewone-pagina";
  if (BUITEN.test(st.join("/") + " " + kop)) return "buitenland";
  if (GOKKEN.test(kop)) return "reclame";
  if (/^\s*(?:d-)?\d{5}\s+\p{L}{3}/iu.test(kop) || /(^|\/)immobilien\//.test(st.join("/"))) return "buitenland";
  if (/(\d)\1{7}-(\d)\2{3}-/.test(url)) return "voorbeeld";
  if (/\?$/.test(kop.trim()) || NIEUWS.test(kop) || /^\d+\s+(?:huur)?(?:woningen|appartementen)\b/.test(kop)) return "gewone-pagina";
  const eind = kop.match(/\b(?:till|until|tot|t\/m)\s+(\d{1,2})[\s./-](\d{1,2})[\s./-](20\d\d)\b/);
  if (eind && Date.UTC(+eind[3], +eind[2] - 1, +eind[1]) < Date.now()) return "oud";
  if (ZOEKER.test(kop)) return "zoeker";
  const mj = kop.match(MAAND_JAAR);
  if (mj && Number(mj[1]) < (/* @__PURE__ */ new Date()).getFullYear() - ((/* @__PURE__ */ new Date()).getMonth() < 2 ? 1 : 0)) return "oud";
  if (/\d+\s*(?:t\/m|t-m|tot en met)\s*\d+/.test(kop)) return "complex";
  if (/\b\d[\d. ]*\s*euro\b/.test(kop) && !STRAAT.test(kop)) return "gewone-pagina";
  if (/\b0[\s-]*ong\b/.test(kop) && !(m2 >= 40)) return "geen-huisnummer";
  if (/\b0 (woningen|appartementen|homes|units)\b/.test(kop)) return "niets-vrij";
  if (/^(reset|wis|zoek|filter|sorteer|sort by|toon|verfijn|alle |all |laad)\b/.test(kop) && !STRAAT.test(kop) && !/\d/.test(kop)) return "gewone-pagina";
  const t = String(tekst2 || "");
  if (t) {
    if (JAARPRIJS.test(t)) return "zakelijk";
    if (ZAKELIJK_TEKST.test(t) && !WOON_TEKST.test(titel + " " + t.replace(new RegExp(ZAKELIJK_TEKST.source, "gi"), " "))) return "zakelijk";
    if (KOOP_TEKST.test(t) && !HUUR_TEKST.test(t)) return "koop";
    if (/(?:€|\bEUR\b)\s*(?:(?:[5-9]\d|\d{3})[.,]\d{3}|\d{3}\s\d{3}(?!\s*m)|\d[.,]\d{3}[.,]\d{3}|[5-9]\d{4}|\d{6,7})(?![.,]?\d)/.test(t) && !/\b(te huur|huurprijs|kale huur|for rent|rental price|huurwoning)\b/i.test(titel + " " + t)) return "koop";
  }
  if (m2 >= 250 && huur && huur / m2 < 7.5 && type !== "Huis" && !/\b(slaapkamers?|bedrooms?|villa|woonhuis|boerderij)\b/i.test(titel + " " + t)) return "zakelijk";
  return "";
}
var LEEG = /^(\(.*\)|huurwoning|huurappartement|woonruimte|appartement|woonhuis|woning|huis|studio|kamer|bovenwoning|benedenwoning|maisonnette|overdracht|kenmerken|omschrijving|algemeen|kale huurprijs:?|huurprijs:?|vastgoedeigenaren|beschikbaar|available|te huur|for rent|huur|excl\.?|incl\.?|nieuw|new|in centrum|bij ov.*|in bosrijke omgeving|k\.?\s?k\.?.*|bekijk.*|perporty|property|lees meer|meer info.*|details|klik hier|e \d+|\d+|€.*|-|—)?$/i;
var KLEIN = /* @__PURE__ */ new Set(["van", "de", "den", "der", "het", "'t", "aan", "op", "in", "te", "ten", "ter", "en", "bij", "over", "tot", "the", "of"]);
var ID_STUK = /^([0-9a-f]{12,}|\d+|[a-z]{1,3}-?\d{3,}[a-z0-9]*|[0-9a-f-]{30,}|object|detail|details|tijdelijk-huren|woonruimte|huren|huur|appartement|woonhuis|kamer|studio)$/i;
var plat = (s) => String(s || "").toLowerCase().replace(/[^\p{L}\d]/gu, "");
var reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var ANDERE_NAAM = { Driebergen: ["Driebergen-Rijsenburg"], "Den Haag": ["'s-Gravenhage", "s-Gravenhage", "s Gravenhage", "The Hague"], "Den Bosch": ["'s-Hertogenbosch", "s-Hertogenbosch", "s Hertogenbosch"] };
function zonderStad(t, stad) {
  if (!stad) return t;
  for (const naam of [...ANDERE_NAAM[stad] || [], stad]) {
    const n = reEsc(naam).replace(/[ -]/g, "[ -]").replace(/^'/, "['\u2019]?");
    const eind = t.replace(new RegExp("[\\s,\u2013\u2014|(-]+" + n + "\\)?$", "i"), "");
    if (eind !== t && /\p{L}{3}/u.test(eind)) t = eind;
    const begin = t.replace(new RegExp("^" + n + "[\\s,\u2013\u2014:|-]+(?=\\S)", "i"), "");
    if (begin !== t && (STRAAT.test(begin) || /\p{L}{3}.*(\d|\bong\b)/u.test(begin) || /\p{L}{4}/u.test(begin) && new RegExp("^" + n + "\\s*[,\u2013\u2014|:]", "i").test(t))) t = begin;
    const midden = t.match(new RegExp("^(.*?\\S)[\\s,\u2013\u2014-]+" + n + "(?![\\p{L}\\d]).*$", "iu"));
    if (midden && (STRAAT.test(midden[1]) || /\p{L}{3}.*\s\d+\s?[a-z]?$/iu.test(midden[1]))) t = midden[1];
  }
  t = t.replace(/(?:\s*[–—-]\s+[^–—]*?\b|[\s,–—-]+)(?:(?:studenten)?kamer|appartement|apartment|room|studio|woning|huis)\s+(?:in|te)$/i, "").replace(/\s0$/, "");
  return t.replace(/[\s,–—|-]+$/, "").trim();
}
var TEKENS = { amp: "&", nbsp: " ", euro: "\u20AC", eacute: "\xE9", egrave: "\xE8", euml: "\xEB", iuml: "\xEF", ouml: "\xF6", uuml: "\xFC", rsquo: "\u2019", lsquo: "\u2018", quot: '"', apos: "'", ndash: "\u2013", mdash: "\u2013", sup2: "\xB2", hellip: "\u2026" };
function schoneTekst(t) {
  return String(t || "").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16) || 32)).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 32)).replace(/&([a-z]+\d?);/gi, (heel, n) => TEKENS[n.toLowerCase()] ?? heel).replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202f\ufeff\ufffd]/g, " ").replace(/[\u2190-\u21ff\u2500-\u27bf\u2b00-\u2bff\ue000-\uf8ff]|[\u{1f000}-\u{1faff}]/gu, " ").replace(/\s+/g, " ").trim();
}
function rareTitel(titel, url = "") {
  const t = String(titel || "").trim();
  if (!/\p{L}{3}/u.test(t) && !/^\p{Lu}\S{0,3}\s?\d/u.test(t)) return true;
  if (/\.(jpe?g|png|webp|gif|svg|pdf|php|html?|aspx?)$/i.test(t) || /[<>{}\[\]=]|https?:|www\./i.test(t)) return true;
  if (/\s/.test(t) || STRAAT.test(t)) return false;
  let st = [];
  try {
    st = decodeURIComponent(new URL(url).pathname).split("/").filter(Boolean);
  } catch {
  }
  if (st.some((s) => s.toLowerCase() === t.toLowerCase() && s.length <= 24 && /[a-z][A-Z]|[A-Z][a-z]+[A-Z]|\d[a-z]|[a-z]\d/.test(s))) return true;
  return t.length >= 6 && /\d/.test(t) && !/^\d+-?(kamer|persoons)/i.test(t);
}
function titelUitLink(url, stad = "") {
  const st = padStukken(url).map((s) => s.replace(/\.(html?|php|aspx?)$/, ""));
  for (let i = st.length - 1; i >= 0; i--) {
    if (!/[-_+ ]/.test(st[i]) && rareTitel(st[i], url)) continue;
    let s = st[i].replace(/[-_]h?[0-9a-f]{8}-[0-9a-f]{4}-.*$/, "").replace(/[-_]?ref[-_]\d+$/, "").replace(/[-_][0-9a-f]{16,}$/, "").replace(/[-_](?:[a-z]{0,2}\d{4,}|n\d{5,})$/, "");
    s = s.replace(/^(huis|appartement|woning|object)[-_]\d{5,}[-_]/, "").replace(/[-_]\d{4}[-_]?[a-z]{2}(?=[-_]|$)/, (m, o) => o > 4 ? "" : m);
    if (ID_STUK.test(s) || (s.match(/\p{L}/gu) || []).length < 4 || OVERZICHT.test(s)) continue;
    const pc = s.match(/^(.+?)[-_]\d{4}[a-z]{2}(?:[-_](.+))?$/);
    if (pc) s = plat(pc[1]) === plat(stad) && pc[2] ? pc[2] : pc[1];
    s = s.replace(/^(woning-)?(te-huur|for-rent|huurwoning)[-_]/, "").replace(/[-_]+/g, " ").replace(/,/g, "").trim();
    s = s.split(" ").map((w, j) => j && KLEIN.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    return zonderStad(s, stad);
  }
  return "";
}
var GEEN_NAAM = /^(appartement(en)?|apartment|studio|kamer|room|studentenkamer|woning|woonhuis|huis|villa|bosvilla|penthouse|loft|te|huur|leuke?|mooie?|ruime?|luxe|prachtige?|nieuw(bouw)?|gemeubileerde?|gerenoveerde?|gestoffeerde?|moderne?|zeer|volledig|tijdelijke?|unieke?|aan|in|op|en|bij|nabij|the|of|over|tot|met|for|rent)$/i;
function alleenAdres(t) {
  if (t.length <= 40) return t;
  const d = t.split(" ");
  let i = d.length - 1;
  while (i >= 0 && !(STRAAT.test(d[i]) && (i === d.length - 1 || /^(\d|nabij|vlakbij|near|met|with|[–—|-]$)/i.test(d[i + 1])))) i--;
  if (i < 0) return t;
  let b2 = i;
  while (b2 > 0 && i - b2 < 4 && !GEEN_NAAM.test(d[b2 - 1]) && (KLEIN.has(d[b2 - 1].toLowerCase()) || /^\p{Lu}[\p{L}.'’]+$/u.test(d[b2 - 1]))) b2--;
  while (b2 < i && /^(de|het|den|der|een)$/.test(d[b2])) b2++;
  return d.slice(b2, i + 3).filter((x, j) => j <= i - b2 || /^\d/.test(x) || /^[A-Za-z]$/.test(x) && /\d$/.test(d[b2 + j - 1])).join(" ");
}
var zonderTeHuur = (t) => t.replace(/\s+(?:apartment|house|room|studio|appartement|woning|huis|kamer)\s+(?:for rent|te huur)$/i, "").replace(/\s+(?:for rent|te huur)$/i, "");
function netteTitel(titel, stad = "", url = "") {
  let t = schoneTekst(titel);
  if (rareTitel(t, url)) t = titelUitLink(url, stad);
  for (let i = 0; i < 4; i++) {
    const beter = eenKeerNet(t, stad, url);
    if (beter === t) break;
    t = beter;
  }
  return t;
}
function eenKeerNet(titel, stad, url) {
  let t = String(titel || "").replace(/&amp;/g, "&").replace(/\s+/g, " ").replace(/\s+,/g, ",").trim();
  t = t.replace(/^\((?:excl|incl)[^)]*\)\s*/i, "").replace(/^(?:(?:te huur|for rent|nieuw|new)\b\s*[:|–-]?\s*)+/i, "").replace(/^verhuur\s*[:|–-]\s*/i, "");
  t = t.replace(/^(?:vanaf|per|from|available from)\s+(?:direct|\d{1,2}[-/ ][a-z0-9]+[-/ ]\d{2,4})\s*/i, "");
  t = t.replace(/^\d{4}\s?[A-Z]{2}\b[\s,]*/, "");
  const kort = t.replace(/\s+(?:size \d|type woonruimte\s*:|beschikbaar per\s*:|woonoppervlakte\s*:|huurprijs\s*:).*$/i, "").replace(/^[A-Z]{2}\d{4}(?:\.\d+)?\s+(?=\p{L}{4})/u, "").replace(/^(?:\p{L}+ )?p\.\s?m\.\s+(?=\p{Lu})/iu, "").replace(/\s+[–-]\s+p\.\s?m\..*$/i, "").replace(/^nieuwbouw\s+(?=.*\p{L}{4}.*\d)/iu, "");
  if (/\p{L}{4}/u.test(kort)) t = kort;
  t = t.replace(/^(\p{Lu}[\p{L}-]+),\s+(?!(?:kamer|appartement|unit|room|studio|type|bouwnummer|nr|huis)\b)((?:\p{L}[\p{L}.]*)(?:\s\p{L}[\p{L}.]*){0,3})\s+(\d+\s?\S{0,6})$/iu, (heel, a, b2, c) => /^(de|het|van|den|der|ten|ter|'t)$/i.test(b2.split(" ")[0]) || STRAAT.test(a) ? `${b2} ${a} ${c}` : heel);
  const pc = t.search(/[\s,(]*\b\d{4}\s?[A-Z]{2}\b/);
  if (pc >= 4) t = t.slice(0, pc);
  t = t.replace(/\s+\d{2,3}\s*m\s?(?:2|²)$/i, "").replace(/(\d\S*)\s+\d{4}\s?[a-z]{2}$/i, "$1").replace(/(\p{L}{3})\s+(?:woningen\s+)?\d+\s+(?:woningen|appartementen)\b.*$/iu, "$1");
  t = t.replace(/[\s,–—-]+(?:nederland|the netherlands|netherlands|holland)$/i, "");
  t = t.replace(/(?:[\s,–—-]+(?:\/\s?mnd|p\/m|p\.?\s?m\.?|per maand|excl\.?|incl\.?))+$/i, "");
  t = zonderTeHuur(t);
  t = t.replace(/^(?:huis|appartement|woning|object)\s+\d{5,}\s+/i, "");
  t = t.replace(/^(?:eengezinswoning|tussenwoning|hoekwoning|appartement|bovenwoning|benedenwoning|maisonnette|herenhuis)\s+(?=\S{3}.*\d)/i, "");
  const w = t.split(" "), kaal2 = w.map((x) => x.toLowerCase().replace(/[^\p{L}\d]/gu, ""));
  for (let k = 2; k <= w.length - 2; k++) {
    if (kaal2[k] && kaal2[k].length > 1 && kaal2[k] === kaal2[0] && kaal2[k + 1] === kaal2[1]) {
      t = w.slice(0, k).join(" ");
      break;
    }
  }
  t = zonderStad(t, stad);
  t = alleenAdres(t);
  if (url) {
    const uitLink = titelUitLink(url, stad);
    const alleenStad = stad && plat(t) === plat(stad);
    if (uitLink && uitLink.length >= 3 && (LEEG.test(t) || alleenStad && plat(uitLink) !== plat(t) || !STRAAT.test(t) && STRAAT.test(uitLink) || !STRAAT.test(t) && !/\d/.test(t) && /\p{L}{4}.*\s\d/u.test(uitLink))) t = zonderTeHuur(alleenAdres(uitLink));
  }
  if (t.length > 7 && t === t.toUpperCase() && /\p{L}{4}/u.test(t)) t = t.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b2) => a + b2.toUpperCase());
  t = t.replace(/^[\s,–—|·•-]+|[\s,–—|·•-]+$/g, "").replace(/(\d\S*)\s+te$/i, "$1").replace(/(\S{3})\s+(?:in|aan|aan de|aan het|op|bij|met|vanaf)$/i, "$1").slice(0, 90).trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// src/extract.mjs
var WOONTYPES = /* @__PURE__ */ new Set(["Apartment", "House", "SingleFamilyResidence", "Residence", "Accommodation", "Room", "RealEstateListing", "Product", "ApartmentComplex"]);
var PRIJS = /(?:€|\bEUR\b)\s*\d[\d.,]*|(?<![\d.,])(?:\d{1,2}[.,]\d{3}|\d{3,4})(?:[.,](?:-|\d{2}))?\s*(?:€|euro\b|p\/m|p\.\s?m\.|per maand|\/\s?(?:mnd|maand|month)|per month|pcm)/i;
var OVERSLAAN = /^(script|style|noscript|svg|template|head)$/;
function tekstVan(el) {
  const delen2 = [];
  (function loop(n) {
    if (n.type === "text") delen2.push(n.data);
    else if (n.type === "tag" && !OVERSLAAN.test(n.name)) {
      for (const c of n.children || []) loop(c);
      delen2.push(" ");
    }
  })(el);
  return delen2.join(" ").replace(/\s+/g, " ").trim();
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
function uitJsonLd($, basis, los = false) {
  const knopen = [];
  $('script[type="application/ld+json"]').each((_, s) => {
    try {
      verzamelLd(JSON.parse($(s).contents().text()), knopen);
    } catch {
    }
  });
  const uit2 = [];
  for (const n of knopen) {
    const url = absoluut(n.url || n["@id"], basis) || (los ? basis : null);
    const aanbod = Array.isArray(n.offers) ? n.offers[0] : n.offers;
    const huur = getal(aanbod && (aanbod.price ?? aanbod.priceSpecification)) ?? getal(n.price);
    if (!url || !huur) continue;
    const adres2 = n.address && typeof n.address === "object" ? n.address : {};
    uit2.push({
      url,
      huur,
      titel: n.name || adres2.streetAddress || "",
      stad: adres2.addressLocality || "",
      postcode: adres2.postalCode || "",
      m2: getal(n.floorSize),
      kamers: getal(n.numberOfRooms) ?? (getal(n.numberOfBedrooms) != null ? getal(n.numberOfBedrooms) + 1 : null),
      tekst: [n.name, typeof n.address === "string" ? n.address : "", n.description ? String(n.description).slice(0, 300) : ""].join(" ")
    });
  }
  return uit2;
}
function inMenu($, el) {
  if ($(el).closest("nav,aside").length) return true;
  const $kop = $(el).closest("header,footer");
  if ($kop.length && !$kop.closest("article,li,main,section").length) return true;
  const $form = $(el).closest("form");
  return $form.length > 0 && $form.text().length < 4e3 && !$form.find("article,h2,h3").length;
}
var PER_MAAND = /\d[\d.,-]*\s*(?:excl\.?|incl\.?|\(.{0,20}\))?\s*(?:p\.?\s?\/?\s?m\b\.?|per maand|\/\s?(?:mnd|maand|month|mo)\b|per month|pcm)/i;
var WEG_KENMERK = /(?<!(?:niet|not|hide|geen|toon|show)[-_ ]?)(?<![a-z])(?:reeds[-_ ]?)?(?:verhuurd|rented(?:[-_ ]?out)?|onder[-_ ]?optie|under[-_ ]?option|onder[-_ ]?bod|verkocht|sold)(?![a-z])/i;
function isWegKaart($, el) {
  let weg = false;
  $(el).find("[class],[data-status],img").add(el).each((_, x) => {
    const a = x.attribs || {};
    const s = [a.class, a["data-status"], ...x.name === "img" ? [String(a.src || "").split("/").pop(), a.alt, a.title, String(a["data-src"] || "").split("/").pop()] : []].filter(Boolean).join(" ");
    if (s && WEG_KENMERK.test(s)) {
      weg = true;
      return false;
    }
  });
  return weg;
}
function uitKaarten($, basis) {
  const host = new URL(basis).host;
  const uit2 = [];
  $("body *").each((_, el) => {
    if (el.type !== "tag" || OVERSLAAN.test(el.name)) return;
    const kort = $(el).text();
    const plat2 = kort.length > 400 ? "" : kort.replace(/\s+/g, " ").trim();
    if (!plat2 || plat2.length > 90 || !PRIJS.test(plat2)) return;
    if (plat2.length > 60 && $(el).children().length > 3) return;
    if (inMenu($, el)) return;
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
    const tekst2 = tekstVan(gevonden);
    const links = $k.is("a[href]") ? $k : $k.find("a[href]");
    if (tekst2.length > 1500 || links.length > 12) return;
    if (!$k.find("h1,h2,h3,h4,h5").length && !/\d\s*m\s?(?:²|2)|kamer|room/i.test(tekst2) && !PER_MAAND.test(tekst2) && !/\b(te huur|for rent)\b/i.test(tekst2)) return;
    const $kop = $k.find("h1,h2,h3,h4,h5,[class*=title],[class*=titel],[class*=address],[class*=adres],[class*=street],[class*=straat]").first();
    let $link = $kop.find("a[href]").first();
    if (!$link.length) $link = $kop.closest("a[href]");
    if (!$link.length) $link = links.filter((_2, a) => !!absoluut($(a).attr("href"), basis)).first();
    const url = absoluut($link.attr("href"), basis);
    if (!url) return;
    try {
      if (!zelfdeSite(new URL(url).host, host)) return;
    } catch {
      return;
    }
    const titel = ($kop.length ? tekstVan($kop.get(0)) : "") || $link.attr("title") || tekstVan($link.get(0)) || $k.find("img[alt]").attr("alt") || "";
    uit2.push({ url, titel: titel.replace(PRIJS, "").trim(), tekst: isWegKaart($, gevonden) ? tekst2 + " (verhuurd)" : tekst2 });
  });
  return uit2;
}
function uitLinkgroepen($, basis) {
  const b2 = new URL(basis);
  const basisPad = b2.pathname.replace(/\/$/, "");
  const groepen = /* @__PURE__ */ new Map();
  const padVan2 = (a) => {
    const url = absoluut($(a).attr("href"), basis);
    if (!url) return null;
    let u;
    try {
      u = new URL(url);
    } catch {
      return null;
    }
    if (!zelfdeSite(u.host, b2.host)) return null;
    const pad = u.pathname.replace(/\/$/, "");
    if (!pad || pad === basisPad || /\.(jpe?g|png|webp|gif|pdf|svg)$/i.test(pad) || /\/(page|pagina|p)\/\d+$/i.test(pad)) return null;
    return { pad, url: u.origin + u.pathname + u.search };
  };
  $("a[href]").each((_, a) => {
    if (inMenu($, a)) return;
    const p = padVan2(a);
    if (!p) return;
    const st = p.pad.split("/").filter(Boolean);
    const namen = [st.slice(0, -1).join("/") || "/"];
    if (st.length >= 3 && /^(?=.*\d)[0-9a-z-]{4,}$/i.test(st[st.length - 1])) namen.push("#" + st.length + (/^[a-z]{2}$/.test(st[0]) ? st[0] : ""));
    for (const voor of namen) {
      if (!groepen.has(voor)) groepen.set(voor, /* @__PURE__ */ new Map());
      const g = groepen.get(voor);
      if (!g.has(p.pad) && g.size < 200) g.set(p.pad, { el: a, url: p.url });
    }
  });
  const HEEFT_PRIJS = /€\s*\d|\d{3}(?:[.,]-)?\s*(?:p\/m|p\.m\.|per maand|\/\s?mnd|\/\s?maand)/i;
  let beste = [];
  for (const g of groepen.values()) {
    if (g.size < 3) continue;
    const aantalIn = (el) => {
      const s = /* @__PURE__ */ new Set();
      $(el).find("a[href]").each((_, a) => {
        const p = padVan2(a);
        if (p && g.has(p.pad)) s.add(p.pad);
      });
      return s.size;
    };
    const kaarten = [];
    for (const { el, url } of g.values()) {
      let k = el;
      while (k.parent && k.parent.type === "tag" && k.parent.name !== "body" && k.parent.name !== "html" && aantalIn(k.parent) <= 1) k = k.parent;
      const tekst2 = tekstVan(k);
      if (tekst2.length > 1500 || !HEEFT_PRIJS.test(tekst2)) continue;
      const $k = $(k);
      const $kop = $k.find("h1,h2,h3,h4,h5,[class*=title],[class*=titel],[class*=address],[class*=adres],[class*=street],[class*=straat]").first();
      const voorPrijs = tekst2.split(/€|\d{3}(?:[.,]-)?\s*p\/m/)[0].trim();
      const slug = decodeURIComponent(url.split("?")[0].split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ");
      const titel = ($kop.length ? tekstVan($kop.get(0)) : "") || $(el).attr("title") || (voorPrijs.length >= 5 && voorPrijs.length <= 110 ? voorPrijs : "") || $k.find("img[alt]").attr("alt") || slug;
      kaarten.push({ url, titel: titel.replace(PRIJS, "").trim(), tekst: tekst2 });
    }
    if (kaarten.length >= 3 && kaarten.length > beste.length) beste = kaarten;
  }
  return beste;
}
var K = {
  huur: /^(huurprijs|huur|kalehuur|kale_huur|huursom|maandhuur|rent|rentprice|rent_price|rentalprice|rental_price|monthlyrent|monthly_rent|basicrent|basic_rent|grossrent|netrent|totalrent|price|prijs|priceperMonth)$/i,
  stad: /^(city|plaats|woonplaats|plaatsnaam|place|locality|stad|town|addresslocality|cityname|city_name)$/i,
  adres: /^(address|adres|street|straat|straatnaam|streetname|street_name|fulladdress|full_address|addressline1|title|titel|name|naam)$/i,
  nummer: /^(housenumber|house_number|huisnummer|number|streetnumber)$/i,
  link: /^(url|link|permalink|uri|path|href|detailurl|detail_url|detaillink|fullurl)$/i,
  m2: /^(livingarea|living_area|woonoppervlakte|oppervlakte|surface|surfacearea|floorarea|floor_area|area|areadwelling|gebruiksoppervlakte|m2|size)$/i,
  kamers: /^(rooms|kamers|aantalkamers|aantal_kamers|numberofrooms|number_of_rooms|roomcount|totalrooms)$/i,
  slaap: /^(bedrooms|slaapkamers|aantalslaapkamers|aantal_slaapkamers|numberofbedrooms|number_of_bedrooms|bedroomcount)$/i,
  koop: /^(koopprijs|koopsom|saleprice|sale_price|purchaseprice|purchase_price|askingprice)$/i
};
var plat1 = (v) => v && typeof v === "object" && !Array.isArray(v) ? v.name ?? v.naam ?? v.value ?? v.label ?? v.rendered ?? v.amount ?? null : v;
var tekstje = (v) => {
  const p = plat1(v);
  return typeof p === "string" || typeof p === "number" ? String(p).trim() : "";
};
function uitGegevens(knoop, basis, uit2, tel2 = { n: 0 }, diepte = 0) {
  if (!knoop || typeof knoop !== "object" || diepte > 14 || tel2.n++ > 6e4) return;
  if (Array.isArray(knoop)) {
    for (const x of knoop) uitGegevens(x, basis, uit2, tel2, diepte + 1);
    return;
  }
  const pak = (re) => {
    for (const k of Object.keys(knoop)) if (re.test(k)) {
      const t = tekstje(knoop[k]);
      if (t) return t;
    }
    return "";
  };
  const huur = getal(pak(K.huur));
  if (huur >= 150 && huur <= 15e3 && !pak(K.koop)) {
    const adr = knoop.address && typeof knoop.address === "object" ? knoop.address : knoop.adres && typeof knoop.adres === "object" ? knoop.adres : null;
    const uitAdr = (re) => {
      if (!adr) return "";
      for (const k of Object.keys(adr)) if (re.test(k)) {
        const t = tekstje(adr[k]);
        if (t) return t;
      }
      return "";
    };
    const stad = pak(K.stad) || uitAdr(K.stad);
    const straat = uitAdr(/^(street|straat|straatnaam|streetname|street_name|streetaddress|address)$/i) || pak(K.adres);
    const nr = pak(K.nummer) || uitAdr(K.nummer);
    const url = absoluut(pak(K.link), basis);
    if (url && straat && zelfdeSite(new URL(url).host, new URL(basis).host)) {
      const slaap = getal(pak(K.slaap));
      uit2.push({ url, huur, titel: nr && !/\d/.test(straat) ? straat + " " + nr : straat, stad, m2: getal(pak(K.m2)), kamers: getal(pak(K.kamers)) ?? (slaap ? slaap + 1 : null), tekst: Object.values(knoop).map(tekstje).filter((t) => t && t.length < 160).join(" ").slice(0, 700) });
    }
  }
  for (const v of Object.values(knoop)) if (v && typeof v === "object") uitGegevens(v, basis, uit2, tel2, diepte + 1);
}
function jsonBlokken($) {
  const uit2 = [];
  const probeer = (s) => {
    try {
      const o = JSON.parse(s);
      if (o && typeof o === "object") uit2.push(o);
    } catch {
    }
  };
  $("script").each((_, s) => {
    const soort = String($(s).attr("type") || "");
    if (/ld\+json/.test(soort) || $(s).attr("src")) return;
    const t = $(s).contents().text().trim();
    if (t.length < 80 || t.length > 3e6) return;
    if (/json/.test(soort) || /^[[{]/.test(t)) return probeer(t.replace(/;\s*$/, ""));
    for (const m of t.matchAll(/(?:=|\bpush\()\s*([[{])/g)) {
      if (uit2.length > 25) break;
      const eind = sluit(t, m.index + m[0].length - 1);
      if (eind > 0 && eind - m.index > 80) probeer(t.slice(m.index + m[0].length - 1, eind + 1));
    }
  });
  $("[data-page],[data-props],[data-objects],[data-properties],[data-listings],[data-items],[data-json],[wire\\:snapshot],[wire\\:initial-data]").each((_, el) => {
    for (const [k, v] of Object.entries(el.attribs || {})) if (/^(data-|wire:)/.test(k) && /^\s*[[{]/.test(v)) probeer(v);
  });
  return uit2;
}
function sluit(t, i) {
  let d = 0, inS = false;
  for (let j = i; j < t.length; j++) {
    const c = t[j];
    if (inS) {
      if (c === "\\") j++;
      else if (c === '"') inS = false;
      continue;
    }
    if (c === '"') inS = true;
    else if (c === "{" || c === "[") d++;
    else if (c === "}" || c === "]") {
      if (--d === 0) return j;
    }
  }
  return -1;
}
function uitIngebed($, basis) {
  const uit2 = [];
  for (const o of jsonBlokken($)) uitGegevens(o, basis, uit2);
  return uit2;
}
function vervolgPaginas(html, basis, max = 6) {
  const $ = cheerio.load(html);
  const b2 = new URL(basis);
  const NUM = /([?&](?:page|pagina|paged|pg|p|pagenr|pageNumber|currentPage)=)(\d{1,3})\b|(\/(?:page|pagina|p)[\/-]?)(\d{1,3})(?=\/?(?:$|\?))/i;
  let sjabloon = null, hoogste = 1;
  $("a[href],link[rel=next]").each((_, a) => {
    const url = absoluut($(a).attr("href"), basis);
    if (!url) return;
    let u;
    try {
      u = new URL(url);
    } catch {
      return;
    }
    if (!zelfdeSite(u.host, b2.host)) return;
    const kern = b2.pathname.replace(/\/(?:page|pagina|p)[\/-]?\d+\/?$/i, "").replace(/\/$/, "");
    if (kern && !u.pathname.startsWith(kern)) return;
    const m = url.match(NUM);
    if (!m) return;
    const n = Number(m[2] || m[4]);
    if (n < 2 || n > 200) return;
    hoogste = Math.max(hoogste, n);
    if (!sjabloon || n === 2) sjabloon = (i) => url.replace(NUM, (_h, q, _n, p) => (q || p) + i);
  });
  if (!sjabloon) return [];
  return Array.from({ length: Math.min(max, hoogste) - 1 }, (_, i) => sjabloon(i + 2));
}
function extract(html, basis, bron) {
  const uit2 = leesAlles(html, basis, bron);
  const host = (() => {
    try {
      return new URL(basis).host;
    } catch {
      return "";
    }
  })();
  uit2.ruw = uit2.ruw.filter((r) => {
    try {
      return !r.url || zelfdeSite(new URL(r.url, basis).host, host);
    } catch {
      return true;
    }
  });
  return uit2;
}
function leesAlles(html, basisUrl, bron = {}) {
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
  if (ruw.length < 3) {
    const j = uitIngebed($, basisUrl);
    if (j.length > ruw.length) {
      ruw = j;
      methode = "ingebed";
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
var BOUWERS = /realworks|kolibri|skarabee|ogonline|og online|parariusoffice|pararius office|goes & roos|goesenroos|yes-co|yesco|whise|zig websoftware|\/portal\/|hexia|fundadesk|huurportaal|eerlijkbieden|move\.nl|topsite|tigrisnet|webflow|wix\.com|squarespace|elementor|houzez|wp-content|nuxt|_next|livewire|inertia|angular/i;
function kijkVoorbeeld(html) {
  const s = String(html || "");
  const bouwer = (s.match(BOUWERS) || [""])[0].toLowerCase();
  const $ = cheerio.load(s);
  $("script,style,noscript,select,option,template,svg").remove();
  let uit2 = "";
  $("body *").each((_, el) => {
    if (uit2 || el.type !== "tag") return;
    const eigen = $(el).contents().filter((__, n2) => n2.type === "text").text().replace(/\s+/g, " ").trim();
    const m = eigen.match(/(?:€|EUR)\s*(\d[\d.,]*)/);
    if (!m) return;
    const n = Number(m[1].replace(/[.,]\d{1,2}$/, "").replace(/[.,]/g, ""));
    if (!(n >= 350 && n <= 9e3) || /borg|servicekosten|vanaf €? ?\d+ courtage/i.test(eigen)) return;
    const pad = [];
    let k = el, link = "";
    for (let i = 0; i < 6 && k && k.type === "tag" && k.name !== "body"; i++, k = k.parent) {
      pad.push(k.name + (k.attribs.class ? "." + k.attribs.class.trim().split(/\s+/)[0].slice(0, 18) : ""));
      if (!link) link = $(k).is("a[href]") ? $(k).attr("href") : $(k).find("a[href]").first().attr("href") || "";
    }
    uit2 = eigen.slice(0, 50) + " | " + pad.join("<") + " | " + link.slice(0, 70);
  });
  return { b: bouwer, v: uit2 };
}

// src/normalize.mjs
import { createHash } from "node:crypto";

// src/plaatsen.mjs
var WOONPLAATSEN = "'s-Graveland|'s-Gravendeel|'s-Gravenhage|'s-Gravenmoer|'s-Gravenpolder|'s-Gravenzande|'s-Heer Abtskerke|'s-Heer Arendskerke|'s-Heer Hendrikskinderen|'s-Heerenberg|'s-Heerenbroek|'s-Heerenhoek|'s-Hertogenbosch|'t Goy|'t Haantje|'t Harde|'t Loo Oldebroek|'t Veld|'t Waar|'t Zand|'t Zandt|1e Exlo\xEBrmond|2e Exlo\xEBrmond|2e Valthermond|Aadorp|Aagtekerke|Aalden|Aalsmeer|Aalsmeerderbrug|Aalst|Aalsum|Aalten|Aardenburg|Aarlanderveen|Aarle-Rixtel|Aartswoud|Abbega|Abbegea|Abbekerk|Abbenbroek|Abbenes|Abcoude|Achlum|Achterveld|Achthuizen|Achtmaal|Acquoy|Adorp|Aduard|Aegum|Aerdenhout|Aerdt|Afferden|Agelo|Akersloot|Akkrum|Akmarijp|Albergen|Alblasserdam|Alde Leie|Alde Ouwer|Aldeberkeap|Aldebiltsyl|Aldeboarn|Aldegea|Aldehaske|Aldeholtpea|Aldeholtw\xE2lde|Aldemardum|Aldetrine|Aldhoarne|Aldlemmer|Aldskoat|Aldtsjerk|Aldw\xE2ld|Alem|Alkmaar|Allingawier|Almelo|Almen|Almere|Almkerk|Alphen|Alphen aan den Rijn|Alteveer|Altforst|Ambt delden|Ameide|Amen|America|Amerongen|Amersfoort|Ammerstol|Ammerzoden|Amstelhoek|Amstelveen|Amstenrade|Amsterdam|Amsterdam-Duivendrecht|Andel|Andelst|Anderen|Andijk|Ane|Anerveen|Anevelde|Angeren|Angerlo|Anjum|Ankeveen|Anloo|Anna Paulowna|Annen|Annerveenschekanaal|Ansen|Apeldoorn|Appelscha|Appelskea|Appeltern|Appingedam|Arcen|Arkel|Arnemuiden|Arnhem|Arri\xEBn|Arum|Asch|Asperen|Assen|Assendelft|Asten|Augsbuurt|Augustinusga|Austerlitz|Avenhorn|Axel|Azewijn|Baaiduinen|Baaid\xFAnen|Baak|Baambrugge|Baard|Baarland|Baarle-Nassau|Baarlo|Baarn|Baars|Babberich|Babyloni\xEBnbroek|Bad Nieuweschans|Badhoevedorp|Baerd|Baexem|Baflo|Bakel|Bakhuizen|Bakh\xFAzen|Bakkefean|Bakkeveen|Balgoij|Balinge|Balk|Balkbrug|Balloo|Ballum|Baneheide|Banholt|Bant|Bantega|Bantegea|Barchem|Barendrecht|Barger-Compascuum|Barneveld|Barsingerhorn|Basse|Batenburg|Bathmen|Bavel|Bavel AC|Bears|Bedum|Beegden|Beek|Beek en Donk|Beekbergen|Beemte Broekland|Beers|Beerta|Beerze|Beerzerveld|Beesd|Beesel|Beetgum|Beetgumermolen|Beets|Beetstersweach|Beetsterzwaag|Beilen|Beinsdorp|Belfeld|Bellingwolde|Belt-Schutsloot|Beltrum|Bemelen|Bemmel|Beneden-Leeuwen|Bennebroek|Bennekom|Benneveld|Benningbroek|Benschop|Bentelo|Benthuizen|Bentveld|Berg en Dal|Berg en Terblijt|Bergambacht|Bergeijk|Bergen|Bergen aan Zee|Bergen op Zoom|Bergentheim|Bergharen|Berghem|Bergschenhoek|Bergum|Beringe|Berkel en Rodenrijs|Berkel-Enschot|Berkenwoude|Berkhout|Berlicum|Berlikum|Berltsum|Bern|Best|Beugen|Beuningen|Beusichem|Beutenaken|Beverwijk|Biddinghuizen|Bierum|Biervliet|Biest-Houthakker|Biezenmortel|Biggekerke|Bilthoven|Bingelrade|Birdaard|Bitgum|Bitgummole|Bladel|Blankenham|Blaricum|Blauh\xFBs|Blauwestad|Blauwhuis|Bleiswijk|Blesdijke|Blesdike|Bleskensgraaf ca|Blessum|Blija|Blije|Blijham|Blitterswijck|Bloemendaal|Blokker|Blokzijl|Boalsert|Boarnburgum|Boarnsweach|Boarnwert|Boazum|Bocholtz|Bodegraven|Boekel|Boelenslaan|Boelensloane|Boer|Boerakker|Boesingheliede|Boijl|Boksum|Bolsward|Bontebok|Boornbergum|Boornzwaag|Borculo|Borger|Borgercompagnie|Borgsweer|Born|Borne|Bornerbroek|Bornwird|Borssele|Bosch en Duin|Boschoord|Boskoop|Bosschenhoofd|Botlek|Bourtange|Boven-Leeuwen|Bovenkarspel|Bovensmilde|Boxmeer|Boxtel|Boyl|Bozum|Braamt|Brakel|Brandwijk|Brantgum|Breda|Bredevoort|Breedenbroek|Breezand|Breezanddijk|Breskens|Breukelen|Breukeleveen|Brielle|Briltil|Britsum|Britswerd|Britswert|Broek|Broek in Waterland|Broek op Langedijk|Broekhuizen|Broekhuizenvorst|Broekland|Broeksterwoude|Broeksterw\xE2ld|Bronkhorst|Bronneger|Bronnegerveen|Brouwershaven|Bruchem|Brucht|Bruchterveld|Bruinehaar|Bruinisse|Brummen|Brunssum|Bruntinge|Buchten|Budel|Budel-Dorplein|Budel-Schoot|Bueren|Buggenum|Buinen|Buinerveen|Buitenkaag|Buitenpost|Bunde|Bunne|Bunnik|Bunschoten-Spakenburg|Burchwert|Burdaard|Buren|Burgerbrug|Burgerveen|Burgh-Haamstede|Burgum|Burgwerd|Burum|Bussum|Buurmalsen|B\xFBtenpost|Cadier en Keer|Cadzand|Callantsoog|Capelle aan den IJssel|Castelre|Castenray|Casteren|Castricum|Chaam|Clinge|Coevorden|Colijnsplaat|Collendoorn|Colmschate|Cornjum|Cornwerd|Cothen|Creil|Cromvoirt|Cruquius|Cuijk|Culemborg|Daarle|Daarlerveen|Dalem|Dalen|Dalerpeel|Dalerveen|Dalfsen|Dalmsholte|Damwoude|Damw\xE2ld|Darp|De Bilt|De Blesse|De Bult|De Cocksdorp|De Falom|De Feanhoop|De Fochtel|De Gaastmar|De Glind|De Goorn|De Gordyk|De Groeve|De Harkema|De Haule|De Heen|De Heurne|De Himrik|De Hoef|De Hoeve|De Hommerts|De Houtigehage|De Jouwer|De Kiel|De Klomp|De Knipe|De Kompenije|De Koog|De Krim|De Kwakel|De Langelille|De Lemmer|De Lier|De Lytse Jouwer|De Meern|De Moer|De Mortel|De Pein|De Pol|De Pomp|De Punt|De Rijp|De Rips|De Schiphorst|De Steeg|De Tike|De Trieme|De Tynje|De Valom|De Veenhoop|De Waal|De Weere|De Wilgen|De Wilp|De Wylgen|De Zilk|Dearsum|Dedemsvaart|Dedgum|Dedzjum|Deelen|Deest|Deil|Deinum|Delden|Delfgauw|Delfstrahuizen|Delft|Delfzijl|Delwijnen|Demen|Den Andel|Den Bommel|Den Bosch|Den Burg|Den Dolder|Den Dungen|Den Haag|Den Ham|Den Helder|Den Hoorn|Den Horn|Den Hout|Den Ilp|Den Oever|Den Velde|Denekamp|Deurne|Deurningen|Deursen-Dennenburg|Deurze|Deventer|Didam|Dieden|Diemen|Diepenheim|Diepenveen|Dieren|Diessen|Diever|Dieverbrug|Diffelen|Dijken|Diken|Dinteloord|Dinxperlo|Diphoorn|Dirkshorn|Dirksland|Doanjum|Dodewaard|Doenrade|Doesburg|Doetinchem|Doeveren|Doezum|Dokkum|Doldersum|Domburg|Donderen|Dongen|Dongjum|Doniaga|Donkerbroek|Doorn|Doornenburg|Doornspijk|Doorwerth|Dordrecht|Dorst|Drachten|Drachten-Azeven|Drachtstercompagnie|Dreischor|Drempt|Dreumel|Driebergen-Rijsenburg|Drieborg|Driebruggen|Driehuis|Driehuizen|Driel|Driesum|Driewegen|Driezum|Drijber|Drimmelen|Droegeham|Drogeham|Drogteropslagen|Drongelen|Dronrijp|Dronryp|Dronten|Drouwen|Drouwenermond|Drouwenerveen|Drunen|Druten|Drylts|Duiven|Duivendrecht|Duizel|Dunegea|Dussen|Dwingeloo|Eagmaryp|Eagum|Ealah\xFAzen|Ealsum|Eanjum|Earnew\xE2ld|Easterbierrum|Easterein|Easterlittens|Eastermar|Easternijtsjerk|Eastersee|Easterwierrum|Easterw\xE2lde|Easthim|Eastrum|Echt|Echteld|Echten|Echtenerbrug|Eck en Wiel|Eckelrade|Edam|Ede|Edens|Ederveen|Ee|Eede|Eefde|Eelde|Eelderwolde|Eemdijk|Eemnes|Eemshaven|Een|Een-West|Eenrum|Eenum|Eerbeek|Eernewoude|Eersel|Ees|Eesergroen|Eeserveen|Eesterga|Eestrum|Eesveen|Eethen|Eext|Eexterveen|Eexterveenschekanaal|Eexterzandvoort|Egchel|Egmond aan Zee|Egmond aan den Hoef|Egmond-Binnen|Eibergen|Eijsden|Eindhoven|Einighausen|Ekehaar|Eksmoarre|Elahuizen|Elburg|Eldersloo|Eleveld|Elim|Elkenrade|Ell|Ellecom|Ellemeet|Ellertshaar|Ellewoutsdijk|Elp|Elsendorp|Elshout|Elslo|Elsloo|Elspeet|Elst|Emmeloord|Emmen|Emmer-Compascuum|Empe|Emst|Engelum|Engwierum|Enkhuizen|Ens|Enschede|Enspijk|Enter|Enumatil|Epe|Epen|Eppenhuizen|Epse|Erica|Erichem|Erlecom|Erm|Ermelo|Erp|Esbeek|Esch|Escharen|Espel|Est|Etten|Etten-Leur|Europoort|Eursinge|Everdingen|Evertsoord|Ewijk|Exloo|Exlo\xEBrveen|Exmorra|Eygelshoven|Eys|Ezinge|Farmsum|Feankleaster|Feanw\xE2lden|Feerwerd|Feinsum|Ferwerd|Ferwert|Ferwoude|Ferw\xE2lde|Fijnaart|Finkegea|Finkum|Finsterwolde|Firdgum|Fleringen|Fluitenberg|Flyl\xE2n|Fochteloo|Follega|Follegea|Folsgare|Folsgeare|Formearum|Formerum|Foudgum|Foxhol|Foxwolde|Franeker|Frederiksoord|Friens|Frieschepalen|Frjentsjer|Froombosch|Froubuorren|Fryske Peallen|Furdgum|Gaanderen|Gaast|Gaastmeer|Galder|Gameren|Gapinge|Garderen|Garijp|Garmerwolde|Garminge|Garnwerd|Garrelsweer|Garsthuizen|Garyp|Gassel|Gasselte|Gasselternijveen|Gasselternijveenschemond|Gastel|Gasteren|Gau|Gauw|Geelbroek|Geerdijk|Geersdijk|Geertruidenberg|Geervliet|Gees|Geesbrug|Geesteren|Geeuwenbrug|Geffen|Geijsteren|Geldermalsen|Gelderswoude|Geldrop|Geleen|Gellicum|Gelselaar|Gemert|Gemonde|Genderen|Gendringen|Gendt|Genemuiden|Gennep|Genum|Gerkeskleaster|Gerkesklooster|Gersleat|Gersloot|Geulle|Giekerk|Giesbeek|Giessen|Giessenburg|Gieten|Gieterveen|Giethmen|Giethoorn|Gilze|Ginnum|Glane|Glimmen|Goaijingahuzen|Goai\xEFngaryp|Goai\xEFngea|Godlinze|Goedereede|Goes|Goingarijp|Goirle|Goor|Gorinchem|Gorredijk|Gorssel|Gouda|Gouderak|Goudriaan|Goudswaard|Goutum|Go\xEBnga|Go\xEBngahuizen|Graauw|Grafhorst|Graft|Gramsbergen|Grashoek|Grathem|Grave|Greonterp|Grevenbicht|Griendtsveen|Grijpskerk|Grijpskerke|Groede|Groenekan|Groeningen|Groenlo|Groesbeek|Groessen|Groet|Grolloo|Groningen|Gronsveld|Groot-Ammers|Grootebroek|Grootegast|Grootschermer|Grou|Grouw|Grubbenvorst|Gulpen|Guttecoven|Gytsjerk|Haaften|Haaksbergen|Haalderen|Haaren|Haarle|Haarlem|Haarlemmerliede|Haarlo|Haarsteeg|Haarzuilens|Haastrecht|Haelen|Hagestein|Haghorst|Haler|Halfweg|Hall|Halle|Hallum|Halsteren|Handel|Hank|Hansweert|Hantum|Hantumeruitburen|Hantumer\xFAtbuorren|Hantumhuizen|Hantumhuzen|Hapert|Haps|Harbrinkhoek|Hardegarijp|Hardenberg|Harderwijk|Hardinxveld-Giessendam|Haren|Harfsen|Harich|Haringhuizen|Harkema|Harkstede|Harlingen|Harmelen|Harns|Harreveld|Harskamp|Hartwerd|Hartwert|Haskerdijken|Haskerdiken|Haskerhoarne|Haskerhorne|Hasselt|Hattem|Hattemerbroek|Haule|Haulerwijk|Haulerwyk|Hauwert|Havelte|Havelterberg|Hazerswoude-Dorp|Hazerswoude-Rijndijk|Hedel|Hedikhuizen|Hee|Heech|Heeg|Heel|Heelsum|Heelweg|Heemserveen|Heemskerk|Heemstede|Heenvliet|Heerde|Heerenveen|Heerewaarden|Heerhugowaard|Heerjansdam|Heerle|Heerlen|Heesbeen|Heesch|Heesselt|Heeswijk-Dinther|Heeten|Heeze|Hegebeintum|Hegelsom|Hei- en Boeicop|Heibloem|Heide|Heijen|Heijenrath|Heijningen|Heikant|Heilig Landstichting|Heiligerlee|Heiloo|Heinenoord|Heinkenszand|Heino|Hekelingen|Hekendorp|Helden|Helenaveen|Hellendoorn|Hellevoetsluis|Hellouw|Hellum|Helmond|Helvoirt|Hem|Hemelum|Hemmen|Hempens|Hemrik|Hendrik-Ido-Ambacht|Hengelo|Hengevelde|Hengstdijk|Hennaard|Hensbroek|Herbaijum|Herkenbosch|Herkingen|Hernen|Herpen|Herpt|Herten|Hertme|Herveld|Herwen|Herwijnen|Heteren|Heukelom|Heukelum|Heumen|Heusden|Heveadorp|Heythuysen|Hezingen|Hiaure|Hichtum|Hidaard|Hierden|Hieslum|Hijken|Hijlaard|Hijum|Hilaard|Hillegom|Hilvarenbeek|Hilversum|Himmelum|Himpens|Hindeloopen|Hinnaard|Hippolytushoef|Hitsum|Hitzum|Hjerbeam|Hoarne|Hoarnstersweach|Hobrede|Hoedekenskerke|Hoef en Haag|Hoek|Hoek van Holland|Hoenderloo|Hoensbroek|Hoenzadriel|Hoevelaken|Hoeven|Hoge Hexel|Hogebeintum|Hollandsche Rading|Hollandscheveld|Hollum|Holsloot|Holten|Holthees|Holtheme|Holthone|Holtum|Holwerd|Holwert|Holwierde|Hommerts|Homoet|Honselersdijk|Hoofddorp|Hoofdplaat|Hoog Soeren|Hoog-Keppel|Hoogblokland|Hooge Mierde|Hooge Zwaluwe|Hoogeloon|Hoogenweg|Hoogerheide|Hoogersmilde|Hoogeveen|Hoogezand|Hooghalen|Hoogkarspel|Hoogland|Hooglanderveen|Hoogmade|Hoogvliet|Hoogwoud|Hoorn|Hoornaar|Hoornsterzwaag|Horn|Hornhuizen|Horssen|Horst|Houten|Houtigehage|Houwerzijl|Huijbergen|Huins|Huis ter Heide|Huisduinen|Huisseling|Huissen|Huizen|Huizinge|Hulsberg|Hulsel|Hulshorst|Hulst|Hulten|Hummelo|Hunsel|Hurdegaryp|Hurwenen|Hylpen|Hyum|H\xFAns|IJhorst|IJlst|IJmuiden|IJsselham|IJsselmuiden|IJsselstein|IJzendijke|IJzendoorn|Idaard|Idaerd|Idsegahuizum|Idskenhuizen|Idzega|Idzegea|Ie|Iens|Ilpendam|Indijk|Ingber|Ingelum|Ingen|Ingwierrum|Irnsum|It Hearrenfean|It Heidenskip|Itens|Ittervoort|Jaarsveld|Jabeek|Janderum of Ljanderum|Jannum|Janum|Jellum|Jelsum|Jirnsum|Jiskenhuzen|Jislum|Jisp|Jistergea|Jistrum|Jobbegea|Jonkersland|Jonkersl\xE2n|Jonkersvaart|Joppe|Jorwerd|Jorwert|Joure|Jouswier|Jubbega|Julianadorp|Jutrijp|Jutryp|Kaag|Kaard|Kaart|Kaatsheuvel|Kalenberg|Kallenkote|Kamerik|Kampen|Kamperland|Kamperveen|Kantens|Kapel Avezaath|Kapel-Avezaath|Kapelle|Kapellebrug|Katlijk|Kats|Kattendijke|Katwijk|Katwoude|Kedichem|Keent|Keijenborg|Kekerdom|Kelpen-Oler|Kerk Avezaath|Kerk-Avezaath|Kerkdriel|Kerkenveld|Kerkrade|Kerkwerve|Kerkwijk|Kessel|Kesteren|Ketlik|Kiel-Windeweer|Kilder|Kimswerd|Kimswert|Kinderdijk|Kinnum|Kinum|Klaaswaal|Klarenbeek|Klazienaveen|Klazienaveen-Noord|Kleaster-Lidlum|Klein Zundert|Klijndijk|Klimmen|Kloetinge|Klooster Lidlum|Kloosterburen|Kloosterhaar|Kloosterzande|Klundert|Knegsel|Koaldum|Koarnjum|Koarnwert|Koartehimmen|Koatstertille|Kockengen|Koedijk|Koekange|Koewacht|Kolderwolde|Kolderw\xE2lde|Kolham|Kolhorn|Kollum|Kollumerpomp|Kollumersweach|Kollumerzwaag|Kommerzijl|Koningsbosch|Koningslust|Koog aan de Zaan|Kootstertille|Kootwijk|Kootwijkerbroek|Kornhorn|Kornwerderzand|Kortehemmen|Kortenhoef|Kortgene|Koudekerk aan den Rijn|Koudekerke|Koudum|Koufurderrige|Krabbendijke|Kraggenburg|Kreileroord|Krewerd|Krimpen aan de Lek|Krimpen aan den IJssel|Kring van Dorth|Krommenie|Kronenberg|Kropswolde|Kruiningen|Kruisland|Kudelstaart|Kuinre|Kuitaart|Kwadendamme|Kwadijk|Kwintsheul|K\xFBbaard|K\xFBfurderrige|Laag Zuthem|Laag-Keppel|Laag-Soeren|Lage Mierde|Lage Vuursche|Lage Zwaluwe|Lageland|Lambertschaag|Lamswaarde|Landerum|Landhorst|Landsmeer|Langbroek|Langedijke|Langedike|Langelille|Langelo|Langenboom|Langerak|Langeveen|Langeweg|Langezwaag|Langsweagen|Langwar|Langweer|Laren|Lathum|Lattrop-Breklenkamp|Lauwersoog|Lauwerzijl|Ledeacker|Leek|Leende|Leens|Leerbroek|Leerdam|Leermens|Leersum|Leeuwarden|Legemar|Legemeer|Leiden|Leiderdorp|Leidschendam|Leimuiden|Leimuiderbrug|Lekkerkerk|Lekkum|Lellens|Lelystad|Lemele|Lemelerveld|Lemiers|Lemmer|Lengel|Lent|Leons|Lepelstraat|Lettelbert|Lettele|Leunen|Leur|Leusden|Leuth|Leutingewolde|Leuvenheim|Leveroy|Lewedorp|Lexmond|Lichtaard|Lichtenvoorde|Liempde|Lienden|Lierderholthuis|Lieren|Lierop|Lies|Lieshout|Liessel|Lievelde|Lieveren|Lijnden|Limbricht|Limmen|Linde|Linden|Linne|Linschoten|Lioessens|Lions|Lippenhuizen|Lippenhuzen|Lisse|Lisserbroek|Lith|Lithoijen|Ljouwert|Ljussens|Loai\xEFngea|Lobith|Lochem|Loenen|Loenen aan de Vecht|Loenersloot|Loerbeek|Lollum|Lomm|Longerhou|Longerhouw|Loo|Loon|Loon op Zand|Loosbroek|Loosdrecht|Loozen|Lopik|Lopikerkapel|Loppersum|Losdorp|Losser|Lottum|Lo\xEBnga|Lucaswolde|Luddeweer|Luinjeberd|Lunteren|Lutjebroek|Lutjegast|Lutjewinkel|Lutkewierum|Luttelgeest|Lutten|Luttenberg|Luxwoude|Luyksgestel|Lytsewierrum|L\xFAksw\xE2ld|L\xFAnbert|Maarheeze|Maarn|Maarsbergen|Maarssen|Maartensdijk|Maasbommel|Maasbracht|Maasbree|Maasdam|Maasdijk|Maashees|Maasland|Maassluis|Maastricht|Maastricht Airport|Maasvlakte|Macharen|Made|Makkinga|Makkingea|Makkum|Malden|Mander|Manderveen|Mantgum|Mantinge|Maren-Kessel|Margraten|Maria Hoop|Mariahout|Mariaparochie|Marijenkampen|Mari\xEBnberg|Mari\xEBnheem|Mari\xEBnvelde|Markelo|Marken|Markenbinnen|Marknesse|Marle|Marrum|Marssum|Marsum|Marum|Marwijksoord|Mastenbroek|Matsloot|Maurik|Mechelen|Medemblik|Meeden|Meedhuizen|Meerkerk|Meerlo|Meerssen|Meerstad|Meeuwen|Megchelen|Megen|Meijel|Melderslo|Melick|Meliskerke|Melissant|Menaam|Menaldum|Mensingeweer|Meppel|Meppen|Merkelbeek|Merselo|Meteren|Meterik|Metslawier|Mheer|Middelaar|Middelburg|Middelharnis|Middelie|Middelstum|Middenbeemster|Middenmeer|Midlaren|Midlum|Midsland|Midsl\xE2n|Midwolda|Midwolde|Midwoud|Miedum|Mierlo|Mijdrecht|Mijnsheerenland|Mildaam|Mildam|Milheeze|Mill|Millingen aan de Rijn|Milsbeek|Minnertsga|Minnertsgea|Mirns|Mitselwier|Moarre|Moddergat|Moerdijk|Moergestel|Moerkapelle|Moerstraten|Molenaarsgraaf|Molenend|Molenhoek|Molenschot|Molkwar|Molkwerum|Monnickendam|Monster|Montfoort|Montfort|Mook|Mookhoek|Moordrecht|Moorveld|Morra|Muiden|Muiderberg|Mullum|Munnekebuorren|Munnekeburen|Munnekezijl|Munstergeleen|Muntendam|Muntsjesyl|Murns|Mussel|Musselkanaal|M\xFBnein|Naaldwijk|Naarden|Nagele|Nederasselt|Nederhemert|Nederhorst den Berg|Nederland|Nederweert|Nederweert-Eind|Neede|Neer|Neerijnen|Neeritter|Neerkant|Neerlangel|Neerloon|Nes|Netersel|Netterden|Niawier|Nibbixwoud|Niebert|Niehove|Niekerk|Nietap|Nieuw Annerveen|Nieuw Beerta|Nieuw Namen|Nieuw Scheemda|Nieuw- en Sint Joosland|Nieuw-Amsterdam|Nieuw-Balinge|Nieuw-Beijerland|Nieuw-Buinen|Nieuw-Dordrecht|Nieuw-Heeten|Nieuw-Lekkerland|Nieuw-Roden|Nieuw-Schoonebeek|Nieuw-Vennep|Nieuw-Vossemeer|Nieuw-Weerdinge|Nieuwaal|Nieuwdorp|Nieuwe Niedorp|Nieuwe Pekela|Nieuwe Wetering|Nieuwe-Tonge|Nieuwebrug|Nieuwediep|Nieuwegein|Nieuwehorne|Nieuwendijk|Nieuwer Ter Aa|Nieuwerbrug aan den Rijn|Nieuwerkerk|Nieuwerkerk aan den IJssel|Nieuweroord|Nieuwersluis|Nieuweschoot|Nieuwkoop|Nieuwkuijk|Nieuwland|Nieuwlande|Nieuwlande Coevorden|Nieuwleusen|Nieuwolda|Nieuwpoort|Nieuwstadt|Nieuwveen|Nieuwvliet|Niezijl|Niftrik|Nigtevecht|Nij Altoenae|Nij Beets|Nijbroek|Nijbr\xEAge|Nijeberkeap|Nijeberkoop|Nijega|Nijehaske|Nijeholtpade|Nijeholtpea|Nijeholtwolde|Nijeholtw\xE2lde|Nijelamer|Nijelemmer|Nijemardum|Nijemirdum|Nijensleek|Nijetrijne|Nijetrine|Nijeveen|Nijewier|Nijhoarne|Nijhuizum|Nijhuzum|Nijkerk|Nijkerkerveen|Nijland|Nijlande|Nijl\xE2n|Nijmegen|Nijskoat|Nijverdal|Nispen|Nisse|Nistelrode|Noardburgum|Noardw\xE2lde|Nooitgedacht|Noorbeek|Noord-Scharwoude|Noord-Sleen|Noordbeemster|Noordbergum-dorp|Noordbroek|Noordeinde|Noordeloos|Noorden|Noordgouwe|Noordhoek|Noordhorn|Noordlaren|Noordscheschut|Noordwelle|Noordwijk|Noordwijkerhout|Noordwolde|Nootdorp|Norg|Notter|Nuenen|Nuis|Nuland|Numansdorp|Nunhem|Nunspeet|Nuth|Nutter|Nyegea|Obbicht|Obdam|Ochten|Odijk|Odiliapeel|Odoorn|Oeffelt|Oegstgeest|Oene|Oenkerk|Oentsjerk|Oerterp|Offenwier|Offingawier|Oh\xE9 en Laak|Oijen|Oirlo|Oirsbeek|Oirschot|Oisterwijk|Okkenbroek|Olburgen|Oldeberkoop|Oldebroek|Oldeholtpade|Oldeholtwolde|Oldehove|Oldekerk|Oldelamer|Oldemarkt|Oldenzaal|Oldenzijl|Oldeouwer|Oldetrijne|Olst|Olterterp|Ommel|Ommen|Ommeren|Onderdendam|Onna|Onnen|Onstwedde|Ooij|Ooltgensplaat|Oost West en Middelbeers|Oost-Graftdijk|Oost-Souburg|Oostburg|Oostdijk|Oosteind|Oosterbeek|Oosterbierum|Oosterblokker|Oosterend|Oosterhesselen|Oosterhout|Oosterland|Oosterleek|Oosterlittens|Oostermeer|Oosternieland|Oosternijkerk|Oosterstreek|Oosterwierum|Oosterwijk|Oosterwijtwerd|Oosterwolde|Oosterzee|Oosthem|Oosthuizen|Oostkapelle|Oostknollendam|Oostrum|Oostvoorne|Oostwold|Oostwoud|Oostzaan|Ootmarsum|Opeinde|Opende|Ophemert|Opheusden|Opijnen|Oploo|Opmeer|Oppenhuizen|Opperdoes|Oranje|Oranjewoud|Oranjew\xE2ld|Orvelte|Ospel|Oss|Ossendrecht|Ossenisse|Ossenwaard|Ossenzijl|Oterleek|Otterlo|Ottersum|Ottoland|Oud Ade|Oud Annerveen|Oud Gastel|Oud Ootmarsum|Oud Zuilen|Oud-Alblas|Oud-Beijerland|Oud-Vossemeer|Ouddorp|Oude Bildtzijl|Oude Leije|Oude Meer|Oude Niedorp|Oude Pekela|Oude Wetering|Oude Willem|Oude-Tonge|Oudega|Oudehaske|Oudehorne|Oudelande|Oudemirdum|Oudemolen|Oudenbosch|Oudendijk|Oudenhoorn|Ouderkerk aan de Amstel|Ouderkerk aan den IJssel|Oudeschans|Oudeschild|Oudeschip|Oudeschoot|Oudesluis|Oudewater|Oudezijl|Oudheusden|Oudkarspel|Oudkerk|Oudorp|Oudwoude|Ousterhaule|Ousternijegea|Ouwerkerk|Ouwster-Nijega|Ouwsterhaule|Overasselt|Overberg|Overdinkel|Overlangel|Overloon|Overschild|Overslag|Overveen|Ovezande|Paasloo|Paesens|Pannerden|Panningen|Papekop|Papendrecht|Papenhoven|Papenvoort|Parrega|Parregea|Paterswolde|Peazens|Peest|Peins|Peize|Penjum|Peperga|Pepergea|Pernis Rotterdam|Persingen|Pesse|Petten|Philippine|Piaam|Piershil|Pieterburen|Pietersbierum|Pieterzijl|Pijnacker|Pingjum|Pitersbierrum|Plasmolen|Poederoijen|Poeldijk|Polsbroek|Poortugaal|Poortvliet|Poppenwier|Posterholt|Prinsenbeek|Puiflijk|Punthorst|Purmer|Purmerend|Purmerland|Puth|Putte|Putten|Puttershoek|Raalte|Raamsdonk|Raamsdonksveer|Raard|Radewijk|Radio Kootwijk|Raerd|Randwijk|Ransdaal|Rasquert|Ravenstein|Ravenswaaij|Ravenswoud|Ravensw\xE2ld|Readtsjerk|Reahel|Reah\xFBs|Reduzum|Reek|Reeuwijk|Reijmerstok|Reitsum|Rekken|Renesse|Renkum|Renswoude|Ressen|Retranchement|Reusel|Reutum|Reuver|Rha|Rheden|Rhee|Rheeze|Rheezerveen|Rhenen|Rhenoy|Rhoon|Ridderkerk|Rie|Ried|Riel|Rien|Riethoven|Rietmolen|Riis|Rijen|Rijkevoort|Rijkevoort-De Walsert|Rijnsaterwoude|Rijnsburg|Rijperkerk|Rijpwetering|Rijs|Rijsbergen|Rijsenhout|Rijssen|Rijswijk|Rilland|Rinsumageast|Rinsumageest|Ritthem|Rockanje|Roden|Roderesch|Roderwolde|Roelofarendsveen|Roermond|Rogat|Roggel|Rohel|Rolde|Roodeschool|Roodhuis|Roodkerk|Roordahuizum|Roosendaal|Roosteren|Rosmalen|Rossum|Roswinkel|Rotstergaast|Rotstergast|Rotsterhaule|Rottefalle|Rotterdam|Rotterdam-Albrandswaard|Rottevalle|Rottum|Rouveen|Rozenburg|Rozendaal|Rucphen|Ruigahuizen|Ruinen|Ruinerwold|Rumpt|Rutten|Ruurlo|Ryptsjerk|R\xFBgeh\xFAzen|Saaksum|Saasveld|Saaxumhuizen|Sambeek|Sandfirden|Santpoort-Noord|Santpoort-Zuid|Sappemeer|Sas van Gent|Sassenheim|Sauwerd|Schagen|Schagerbrug|Schaijk|Schalkhaar|Schalkwijk|Schalsum|Schardam|Scharendijke|Scharmer|Scharnegoutum|Scharsterbrug|Scharwoude|Scheemda|Scheerwolde|Schellinkhout|Schelluinen|Schermerhorn|Scherpenisse|Scherpenzeel|Schettens|Scheulder|Schiedam|Schiermonnikoog|Schijf|Schijndel|Schildwolde|Schimmert|Schin op Geul|Schingen|Schinnen|Schinveld|Schipborg|Schiphol|Schiphol-Rijk|Schipluiden|Schokland|Schoondijke|Schoonebeek|Schoonhoven|Schoonloo|Schoonoord|Schoonrewoerd|Schoorl|Schore|Schouwerzijl|Schraard|Schuinesloot|Sebaldeburen|Seerijp|Seeryp|Seisbierrum|Sellingen|Serooskerke|Sevenum|Sexbierum|Sibculo|Sibrandabuorren|Sibrandah\xFBs|Siddeburen|Siebengewald|Siegerswoude|Sigersw\xE2ld|Sijbekarspel|Sijbrandahuis|Silvolde|Simonshaven|Simpelveld|Sinderen|Sint Agatha|Sint Annen|Sint Anthonis|Sint Geertruid|Sint Hubert|Sint Jabik|Sint Jansgea|Sint Jansklooster|Sint Jansteen|Sint Joost|Sint Kruis|Sint Maarten|Sint Maartensbrug|Sint Maartensvlotbrug|Sint Nicolaasga|Sint Nyk|Sint Odili\xEBnberg|Sint Pancras|Sint-Annaland|Sint-Anne|Sint-Maartensdijk|Sint-Michielsgestel|Sint-Oedenrode|Sint-Philipsland|Sintjohannesga|Sirjansland|Sittard|Skalsum|Skarsterbr\xEAge|Skearnegoutum|Skerpenseel|Skettens|Skierm\xFBntseach|Skingen|Skraard|Skuzum|Slagharen|Slappeterp|Sleat|Sleen|Sleeuwijk|Slenaken|Sliedrecht|Slijk-Ewijk|Slijkenburg|Slikenboarch|Slochteren|Slootdorp|Sloten|Sluis|Sluiskil|Smakt|Smalle Ee|Smallebrugge|Smelbr\xEAge|Smelle Ie|Smilde|Snakkerbuorren|Snakkerburen|Sneek|Snelrewaard|Sniksweach|Snikzwaag|Snits|Soerendonk|Soest|Soesterberg|Someren|Sommelsdijk|Son en Breugel|Sondel|Sonnega|Sonnegea|Spaarndam|Spaarndam gem. Haarlem|Spanbroek|Spanga|Spankeren|Spannum|Spaubeek|Spier|Spierdijk|Spijk|Spijkenisse|Spijkerboor|Sprang-Capelle|Sprundel|Spui|St. Willebrord|St.-Annaparochie|St.-Jacobiparochie|Stad aan 't Haringvliet|Stadskanaal|Stampersgat|Standdaarbuiten|Staphorst|Starnmeer|Startenhuizen|Starum|Stavenisse|Stavoren|Stedum|Steenbergen|Steendam|Steenderen|Steenenkamer|Steensel|Steenwijk|Steenwijkerwold|Stegeren|Steggerda|Stein|Stellendam|Sterksel|Stevensbeek|Stevensweert|Steyl|Stieltjeskanaal|Stiens|Stitswerd|Stokkum|Stolwijk|Stompetoren|Stoutenburg|Stoutenburg Noord|Stramproy|Streefkerk|Strijbeek|Strijen|Strijensas|Strobos|Stroe|Stroobos|Stuifzand|Stynsgea|Suameer|Suawoude|Sumar|Surch|Surhuisterveen|Surhuizum|Surhuzum|Surh\xFAsterfean|Susteren|Suw\xE2ld|Swalmen|Sweagerbosk|Sweikhuizen|Sweins|Swichum|Swifterbant|Swolgen|S\xE2nfurd|S\xE2nhuzen|Taarlo|Tearns|Teeffelen|Teerns|Tegelen|Ten Boer|Ten Post|Ter Aar|Ter Aard|Ter Apel|Ter Apelkanaal|Ter Heijde|Ter Idzard|Terband|Terbant|Terborg|Terheijden|Terherne|Terhole|Terhorne|Teridzert|Terkaple|Termunten|Termunterzijl|Ternaard|Terneuzen|Teroele|Terschuur|Tersoal|Terwispel|Terwolde|Teteringen|Teuge|Thesinge|Tholen|Thorn|Tiel|Tiendeveen|Tienhoven|Tienhoven aan de Lek|Tienray|Tietjerk|Tijnje|Tilburg|Tilligte|Tinallinge|Tinte|Tirns|Tjalhuizum|Tjalleberd|Tjerkgaast|Tjerkwerd|Tjuchem|Tolbert|Toldijk|Tolkamer|Tollebeek|Tonden|Toornwerd|Toppenhuzen|Tricht|Triemen|Tripscompagnie|Tsjalbert|Tsjalhuzum|Tsjerkgaast|Tsjerkwert|Tsjom|Tsjummearum|Tubbergen|Tuil|Tuitjenhorn|Tuk|Tull en 't Waal|Turns|Twellingea|Twello|Twijzel|Twijzelerheide|Twisk|Twizel|Twizelerheide|Tynaarlo|Tytsjerk|Tzum|Tzummarum|Ubach over Worms|Ubbena|Ubbergen|Uddel|Uden|Udenhout|Uffelte|Ugchelen|Uitdam|Uitgeest|Uithoorn|Uithuizen|Uithuizermeeden|Uitwellingerga|Uitwijk|Ulestraten|Ulft|Ulicoten|Ulrum|Ulvenhout|Ulvenhout AC|Ureterp|Urk|Urmond|Ursem|Usquert|Utrecht|Vaals|Vaassen|Valburg|Valkenburg|Valkenswaard|Valthe|Valthermond|Varik|Varsselder|Varsseveld|Vasse|Veelerveen|Veen|Veendam|Veenendaal|Veenhuizen|Veeningen|Veenklooster|Veenoord|Veenwouden|Veere|Veessen|Vegelinsoard|Vegelinsoord|Veghel|Velddriel|Velden|Veldhoven|Velp|Velsen-Noord|Velsen-Zuid|Velserbroek|Ven-Zelderheide|Venebrugge|Venhorst|Venhuizen|Venlo|Venray|Vessem|Vethuizen|Veulen|Vianen|Vierakker|Vierhouten|Vierhuizen|Vierlingsbeek|Vierpolders|Vijfhuizen|Vijlen|Vilsteren|Vinkega|Vinkel|Vinkenbuurt|Vinkeveen|Visvliet|Vlaardingen|Vlagtwedde|Vledder|Vledderveen|Vleuten|Vlieland|Vlierden|Vlijmen|Vlissingen|Vlist|Vlodrop|Voerendaal|Vogelenzang|Vogelwaarde|Volendam|Volkel|Vollenhove|Vondelingenplaat Rotterdam|Voorburg|Voorhout|Voorschoten|Voorst|Voorthuizen|Vorchten|Vorden|Vorstenbosch|Vortum-Mullem|Vragender|Vredenheim|Vredepeel|Vreeland|Vries|Vriescheloo|Vriezenveen|Vroomshoop|Vrouwenakker|Vrouwenparochie|Vrouwenpolder|Vught|Vuren|Waaksens|Waal|Waalre|Waalwijk|Waarde|Waardenburg|Waarder|Waardhuizen|Waarland|Waaxens|Wachtum|Waddinxveen|Wadenoijen|Wagenberg|Wagenborgen|Wageningen|Walem|Walsoorden|Wamel|Wanneperveen|Wanroij|Wanssum|Wanswerd|Wapenveld|Wapse|Wapserveen|Warder|Warffum|Warfhuizen|Warfstermolen|Warfsterm\xFBne|Warga|Warkum|Warmenhuizen|Warmond|Warns|Warnsveld|Warstiens|Warten|Wartena|Waskemar|Waskemeer|Waspik|Wassenaar|Wateren|Watergang|Waterhuizen|Wateringen|Waterlandkerkje|Waverveen|Wedde|Weerselo|Weert|Weesp|Wehe-den Hoorn|Wehl|Weidum|Weiteveen|Wekerom|Well|Wellerlooi|Welsrijp|Welsum|Wemeldinge|Wenum Wiesel|Wergea|Werkendam|Werkhoven|Wernhout|Wervershoof|Wesepe|Wessem|West-Graftdijk|West-Terschelling|Westbeemster|Westbroek|Westdorp|Westdorpe|Westendorp|Westerbeek|Westerbork|Westerbroek|Westerein|Westeremden|Westergeast|Westergeest|Westerhaar-Vriezenveensewijk|Westerhoven|Westerland|Westerlee|Westernieland|Westervelde|Westervoort|Westerwijtwerd|Westhem|Westhim|Westhoek|Westkapelle|Westknollendam|Westmaas|Westwoud|Westzaan|Wetering|Weteringbrug|Wetsens|Wetsinge|Wetzens|Weurt|Wezep|Wezup|Wezuperbrug|Wichmond|Wier|Wierden|Wieringerwaard|Wieringerwerf|Wierum|Wieuwerd|Wijchen|Wijckel|Wijdenes|Wijdewormer|Wijhe|Wijk aan Zee|Wijk bij Duurstede|Wijk en Aalburg|Wijlre|Wijnaldum|Wijnandsrade|Wijnbergen|Wijngaarden|Wijnjewoude|Wijns|Wijster|Wijtgaard|Wikel|Wilbertoord|Wildervank|Wilhelminadorp|Wilhelminaoord|Willemsoord|Willemstad|Wilnis|Wilp|Wilsum|Winaem|Winde|Windraak|Winkel|Winneweer|Winschoten|Winssen|Winsum|Wintelre|Winterswijk|Winterswijk Brinkheurne|Winterswijk Corle|Winterswijk Henxel|Winterswijk Huppel|Winterswijk Kotten|Winterswijk Meddo|Winterswijk Miste|Winterswijk Ratum|Winterswijk Woold|Wirdum|Wissenkerke|Witharen|Witmarsum|Witte Paarden|Wittelte|Wittem|Witteveen|Wiuwert|Wjelsryp|Woensdrecht|Woerden|Woerdense Verlaat|Wognum|Woldendorp|Wolfheze|Wolphaartsdijk|Wolsum|Woltersum|Wolvega|Wolvegea|Wommels|Wons|Workum|Wormer|Wormerveer|Woubrugge|Woudbloem|Woudenberg|Woudrichem|Woudsend|Wouterswoude|Wouw|Wouwse Plantage|Wurdum|Wynjew\xE2ld|Wyns|Wytgaard|Wytmarsum|W\xE2ldsein|W\xE2ltersw\xE2ld|W\xE2nswert|W\xFBns|Ychten|Ychtenbr\xEAge|Yde|Yerseke|Yndyk|Ypecolsga|Ypekolsgea|Ysbrechtum|Ysselsteyn|Zaamslag|Zaandam|Zaandijk|Zalk|Zaltbommel|Zandberg|Zandeweer|Zandhuizen|Zandpol|Zandvoort|Zeddam|Zeegse|Zeeland|Zeerijp|Zeewolde|Zegge|Zegveld|Zeijen|Zeijerveen|Zeijerveld|Zeist|Zelhem|Zenderen|Zennewijnen|Zetten|Zevenaar|Zevenbergen|Zevenbergschen Hoek|Zevenhoven|Zevenhuizen|Zierikzee|Zieuwent|Zijderveld|Zijdewind|Zijldijk|Zoelen|Zoelmond|Zoetermeer|Zoeterwoude|Zonnemaire|Zonnewijnen|Zorgvlied|Zoutelande|Zoutkamp|Zuid-Beijerland|Zuid-Scharwoude|Zuidbroek|Zuiddorpe|Zuidermeer|Zuiderwoude|Zuidhorn|Zuidlaarderveen|Zuidland|Zuidlaren|Zuidoostbeemster|Zuidschermer|Zuidveen|Zuidveld|Zuidvelde|Zuidwolde|Zuidzande|Zuilichem|Zuna|Zundert|Zurich|Zutphen|Zuurdijk|Zwaag|Zwaagdijk-Oost|Zwaagdijk-West|Zwaagwesteinde|Zwaanshoek|Zwagerbosch|Zwammerdam|Zwanenburg|Zwartebroek|Zwartemeer|Zwartewaal|Zwartsluis|Zweeloo|Zweins|Zwiggelte|Zwijndrecht|Zwinderen|Zwolle|de Lutte|de Wijk|de Woude".split("|");

// src/normalize.mjs
var PLAATSEN = ["Nieuwerkerk aan den IJssel", "Ouderkerk aan de Amstel", "Capelle aan den IJssel", "Krimpen aan den IJssel", "Alphen aan den Rijn", "Berkel en Rodenrijs", "Koog aan de Zaan", "Roelofarendsveen", "Geertruidenberg", "Kootwijkerbroek", "Nieuw-Amsterdam", "'s-Gravenzande", "Bergen op Zoom", "Berkel-Enschot", "Hellevoetsluis", "Oud-Beijerland", "Raamsdonksveer", "Sint-Oedenrode", "Son en Breugel", "'s-Heerenberg", "Anna Paulowna", "Bergschenhoek", "Biddinghuizen", "Heerhugowaard", "Honselersdijk", "Lichtenvoorde", "Almere-Haven", "Badhoevedorp", "Bovenkarspel", "Duivendrecht", "Hilvarenbeek", "IJsselmuiden", "Klazienaveen", "Leidschendam", "Middelharnis", "Monnickendam", "Musselkanaal", "Nieuw-Vennep", "Scherpenzeel", "Valkenswaard", "Barendrecht", "Berg en Dal", "Bloemendaal", "Dedemsvaart", "Eelderwolde", "Grootebroek", "Haaksbergen", "Hoogerheide", "Hoogkarspel", "IJsselstein", "Julianadorp", "Kaatsheuvel", "Kraggenburg", "Kudelstaart", "Nieuwleusen", "Papendrecht", "Paterswolde", "Prinsenbeek", "Schoonebeek", "Spijkenisse", "Stadskanaal", "Steenbergen", "Swifterbant", "Vlaardingen", "Voorschoten", "Voorthuizen", "Vriezenveen", "Waddinxveen", "Westervoort", "Winterswijk", "Zevenbergen", "Zevenhuizen", "Zwijndrecht", "Amersfoort", "Amstelhoek", "Amstelveen", "Appingedam", "Assendelft", "Beekbergen", "Bodegraven", "Bunschoten", "Den Helder", "Diepenheim", "Doetinchem", "Driebergen", "Etten-Leur", "Gendringen", "Genemuiden", "Glanerbrug", "Hardenberg", "Harderwijk", "Heerenveen", "Hengevelde", "Hoenderloo", "Hoevelaken", "Kwintsheul", "Leeuwarden", "Leiderdorp", "Maastricht", "Middelburg", "Middelstum", "Muiderberg", "Nieuwegein", "Nistelrode", "Oegstgeest", "Oisterwijk", "Oosterbeek", "Oosterhout", "Poortugaal", "Ravenstein", "Ridderkerk", "Roosendaal", "Sassenheim", "Sliedrecht", "Spakenburg", "Steenderen", "Teteringen", "Valkenburg", "Varsseveld", "Veenendaal", "Vlissingen", "Vollenhove", "Wageningen", "Wateringen", "Wildervank", "Winschoten", "Wormerveer", "Woudenberg", "Zaltbommel", "Zoetermeer", "Zwanenburg", "Zwartsluis", "Amsterdam", "Apeldoorn", "Barneveld", "Beuningen", "Beverwijk", "Bilthoven", "Bleiswijk", "Breukelen", "Castricum", "Coevorden", "Culemborg", "Den Bosch", "Dordrecht", "Eindhoven", "Emmeloord", "Enkhuizen", "Giethoorn", "Gorinchem", "Groesbeek", "Groningen", "Halsteren", "Harlingen", "Heemskerk", "Heemstede", "Hilversum", "Hoofddorp", "Hoogeveen", "Hoogezand", "Hoogvliet", "Krommenie", "Landgraaf", "Landsmeer", "Maarheeze", "Maassluis", "Marknesse", "Medemblik", "Mijdrecht", "Naaldwijk", "Nieuwkoop", "Nijverdal", "Noordwijk", "Oldenzaal", "Panningen", "Pijnacker", "Purmerend", "Rotterdam", "Rozenburg", "Schijndel", "Staphorst", "Steenwijk", "Terneuzen", "Tubbergen", "Ulvenhout", "Veldhoven", "Vinkeveen", "Warnsveld", "Wassenaar", "Zandvoort", "Zierikzee", "Zuidbroek", "Zuidlaren", "Aalsmeer", "Bennekom", "Bernheze", "Breezand", "Brunssum", "Delfzijl", "Den Haag", "Denekamp", "Deventer", "Drachten", "Eibergen", "Enschede", "Franeker", "Garderen", "Harskamp", "Hillegom", "IJmuiden", "Kerkrade", "Lelystad", "Lunteren", "Maarssen", "Maasland", "Meerssen", "Nijmegen", "Nootdorp", "Nunspeet", "Oirschot", "Oostzaan", "Reeuwijk", "Rijswijk", "Rockanje", "Roermond", "Rosmalen", "Schiedam", "Ter Apel", "Tynaarlo", "Udenhout", "Ugchelen", "Uitgeest", "Uithoorn", "Volendam", "Voorburg", "Voorhout", "Waalwijk", "Wintelre", "Zaandijk", "Zeewolde", "Zevenaar", "Zuidhorn", "Abcoude", "Alkmaar", "Bathmen", "Berghem", "Blokker", "Borculo", "Boskoop", "Boxmeer", "Brielle", "Brummen", "Dalfsen", "De Bilt", "De Lier", "Dronten", "Eerbeek", "Elspeet", "Geldrop", "Gorssel", "Groenlo", "Haarlem", "Halfweg", "Heelsum", "Heerlen", "Helmond", "Hengelo", "Hierden", "Huissen", "Katwijk", "Leerdam", "Leusden", "Markelo", "Naarden", "Nijkerk", "Otterlo", "Rijssen", "Rucphen", "Schagen", "Sittard", "Someren", "Tegelen", "Tilburg", "Utrecht", "Vaassen", "Veendam", "Wierden", "Wijchen", "Woerden", "Wolvega", "Zaandam", "Zundert", "Zutphen", "Aalten", "Aduard", "Almelo", "Almere", "Arnhem", "Beilen", "Bemmel", "Bladel", "Borger", "Boxtel", "Bunnik", "Burgum", "Bussum", "Delden", "Deurne", "Diemen", "Dieren", "Dokkum", "Dongen", "Drunen", "Druten", "Duiven", "Eersel", "Elburg", "Ermelo", "Geleen", "Gennep", "Gieten", "Goirle", "Hattem", "Heerde", "Heesch", "Heiloo", "Holten", "Houten", "Huizen", "Kampen", "Leiden", "Lemmer", "Limmen", "Lochem", "Losser", "Malden", "Meppel", "Mierlo", "Nuenen", "Raalte", "Renkum", "Reusel", "Rheden", "Rhenen", "Ruurlo", "Tholen", "Twello", "Veghel", "Velsen", "Venray", "Vianen", "Vorden", "Waalre", "Winsum", "Wormer", "Zelhem", "Zwolle", "Assen", "Asten", "Baarn", "Bedum", "Breda", "Budel", "Cuijk", "Delft", "Didam", "Doorn", "Eelde", "Emmen", "Gilze", "Gouda", "Haren", "Heeze", "Heino", "Hoorn", "Hulst", "Joure", "Lisse", "Neede", "Ommen", "Peize", "Rhoon", "Rijen", "Roden", "Sneek", "Soest", "Vaals", "Venlo", "Vught", "Weert", "Weesp", "Wezep", "Wijhe", "Zeist", "Zwaag", "Edam", "Goes", "Norg", "Olst", "Tiel", "Uden", "Ulft", "Velp", "Wehl", "Wouw", "Ede", "Oss", "Urk"];
var ANDERS = { "driebergen-rijsenburg": "Driebergen", "'s-gravenhage": "Den Haag", "s-gravenhage": "Den Haag", "s gravenhage": "Den Haag", "the hague": "Den Haag", "'s-hertogenbosch": "Den Bosch", "s-hertogenbosch": "Den Bosch", "s hertogenbosch": "Den Bosch" };
var sleutel = (s) => String(s || "").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
var OPNAAM = new Map(PLAATSEN.map((p) => [sleutel(p), p]));
for (const [k, v] of Object.entries(ANDERS)) OPNAAM.set(k, v);
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var PLAATS_RE = new RegExp("(?<![\\p{L}\\d-])(" + [...OPNAAM.keys()].sort((a, b2) => b2.length - a.length).map((k) => esc(k).replace(/[ -]/g, "[ -]")).join("|") + ")(?![\\p{L}\\d]|-[\\p{L}])", "giu");
function plaatsenIn(tekst2) {
  const uit2 = [];
  for (const m of String(tekst2 || "").replace(/[’`]/g, "'").matchAll(PLAATS_RE)) {
    const naam = OPNAAM.get(sleutel(m[1]).replace(/-/g, " ")) || OPNAAM.get(sleutel(m[1]));
    if (naam) uit2.push(naam);
  }
  return uit2;
}
var platte = (s) => sleutel(s).replace(/^'(?=[st][ -])/, "").replace(/-/g, " ");
var ALLES = /* @__PURE__ */ new Map();
for (const p of WOONPLAATSEN) ALLES.set(platte(p), p);
for (const [k, p] of OPNAAM) ALLES.set(platte(k), p);
var GEWOON_WOORD = /* @__PURE__ */ new Set(["een", "ee", "ie", "est", "enter", "nederland", "nes", "erm", "ens", "spui", "waal", "veen", "loon", "loo", "broek", "winkel", "boer", "balk", "hee", "hem", "stad", "buren"]);
var kenPlaats = (s, min = 3) => {
  const k = platte(s);
  return k.length >= min && !GEWOON_WOORD.has(k) ? ALLES.get(k) || "" : "";
};
var STRAATWOORD = /(straat|weg|laan|plein|kade|gracht|dijk|singel|hof|park|pad|steeg|dreef|ring|markt|baan|plantsoen|haven|erf|burg|wal|heuvel)$/;
function plaatsInSlug(st) {
  const w = st.replace(/\.html?$/, "").split(/[-_]+/).filter(Boolean);
  while (w.length > 2 && (/^\d{4,}$/.test(w[w.length - 1]) || /^(?=.*\d)[0-9a-f]{8,}$/.test(w[w.length - 1]))) w.pop();
  for (let n = Math.min(5, w.length - 1); n >= 1; n--) {
    const voor = w[w.length - n - 1];
    const naam = kenPlaats(w.slice(-n).join(" "));
    const adres2 = /\d/.test(voor) || STRAATWOORD.test(voor) || /^[a-z]$/.test(voor) && /\d/.test(w[w.length - n - 2] || "");
    if (naam && (adres2 || naam.length >= 6)) return naam;
  }
  for (let n = Math.min(5, w.length - 2); n >= 1; n--) {
    if (!/^[a-z]{2}/.test(w[n]) || !w.slice(n).some((x) => STRAATWOORD.test(x) || /\d/.test(x))) continue;
    const naam = kenPlaats(w.slice(0, n).join(" "), n === 1 ? 4 : 3);
    if (naam && (!STRAATWOORD.test(w[n - 1]) || OPNAAM.has(sleutel(naam)))) return naam;
  }
  return "";
}
function plaatsInTitel(titel) {
  const t = String(titel || "").replace(/[\s,]+(nederland|netherlands)$/i, "").trim();
  if (kenPlaats(t, 4)) return kenPlaats(t, 4);
  const delen2 = t.split(/\s*[,–|]\s*|\s+-\s+/).filter(Boolean);
  for (let i = delen2.length - 1; i >= 1; i--) {
    const naam = kenPlaats(delen2[i]);
    if (naam) return naam;
  }
  return plaatsInSlug(t.toLowerCase().replace(/['’]/g, "").replace(/[^\p{L}\d]+/gu, "-").replace(/^-|-$/g, ""));
}
function bepaalStad({ titel = "", tekst: tekst2 = "", url = "", bronStad = "", pagina = false } = {}) {
  let pad = "";
  try {
    pad = decodeURIComponent(new URL(url).pathname).toLowerCase();
  } catch {
  }
  const stukken = pad.split("/").filter(Boolean);
  const los = stukken.map((st) => OPNAAM.get(sleutel(st)) || OPNAAM.get(sleutel(st.replace(/-/g, " "))) || kenPlaats(st, 4)).filter(Boolean);
  if (los.length) return los.length > 1 && /^(Groningen|Utrecht)$/.test(los[0]) ? los[1] : los[0];
  titel = String(titel || "").replace(/[\s,·•|–—-]+$/, "");
  const alles = titel + " " + tekst2;
  const bijPostcode = (t) => {
    const pc = t.match(/\b\d{4}\s?[A-Z]{2}\b[\s,]+((?:[A-Z'][\p{L}'’-]+)(?:\s(?:aan|op|en|den|de|het|ter|bij)\s[\p{L}'’-]+|\s[A-Z][\p{L}'’-]+){0,3})/u);
    if (!pc) return "";
    const w = pc[1].split(/\s+/);
    for (let n = Math.min(5, w.length); n >= 1; n--) {
      const naam = kenPlaats(w.slice(0, n).join(" "), 2);
      if (naam) return naam;
    }
    const bekend = plaatsenIn(pc[1])[0];
    if (bekend) return bekend;
    const eerste = pc[1].split(/\s(?=Appartement|Woning|Huis|Studio|Kamer|Te\b|Huur|Nieuw|Beschikbaar)/)[0].trim();
    return !pagina && eerste.length >= 3 && eerste.length <= 30 && !/omschrijving|nederland|kenmerken|te huur|beschikbaar/i.test(eerste) ? eerste : "";
  };
  const viaPostcode = bijPostcode(pagina ? titel : alles);
  if (viaPostcode) return viaPostcode;
  const inTitel = plaatsenIn(titel);
  if (inTitel.length) return inTitel[inTitel.length - 1];
  for (const st of stukken) {
    const m = st.match(/^([a-z'-]+?)-\d{4}[a-z]{2}-(.*)$/);
    const naam = m && (kenPlaats(m[1]) || kenPlaats(m[2].replace(/-\d+$/, "")));
    if (naam) return naam;
  }
  for (const st of [...stukken].reverse()) {
    const inPad = plaatsenIn(st.replace(/-/g, " "));
    if (inPad.length) return inPad[0];
  }
  const klein = plaatsInTitel(titel) || stukken.map(plaatsInSlug).filter(Boolean).pop();
  if (klein) return klein;
  if (pagina) {
    const p = bijPostcode(tekst2);
    if (p) return p;
  }
  const inTekst = plaatsenIn(tekst2);
  if (inTekst.length) return inTekst[0];
  if (bronStad) return bronStad;
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
  }
  for (const [k, p] of OPNAAM) if (/^[a-z]{6,}$/.test(k) && host.includes(k)) return p;
  return "";
}
var BEDRAG = /(?:€|\bEUR\b)\s*(\d{1,3}(?:\s\d{3})+(?!\d)(?!\s*m\s?(?:²|2))|\d[\d.,]*)/g;
var ZONDER_TEKEN = /(?<![\d.,])(\d{1,2}[.,]\d{3}|\d{3,5})(?:[.,]-|[.,]\d{2})?\s*(?:€|euro\b|p\/m|p\.\s?m\.?(?![a-z])|per maand|\/\s?mnd|\/\s?maand|per month|pcm)/i;
function parsePrijs(tekst2) {
  let eerste = null;
  for (const m of String(tekst2 || "").matchAll(BEDRAG)) {
    let s = m[1].replace(/\s/g, "").replace(/[.,]+$/, "");
    s = s.replace(/[.,]\d{1,2}$/, "");
    s = s.replace(/[.,]/g, "");
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 0) continue;
    if (eerste == null) eerste = n;
    if (n >= 150 && n <= 15e3) return n;
  }
  if (eerste == null) {
    const m = String(tekst2 || "").match(ZONDER_TEKEN);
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
function parseOppervlak(tekst2) {
  const m = String(tekst2 || "").match(/(\d{1,4})(?:[.,]\d+)?\s*(?:m\s?(?:²|2|\^2)(?![\d])|sqm\b|vierkante meter\b)/i);
  return m ? Number(m[1]) : null;
}
function parseKamers(tekst2) {
  const t = String(tekst2 || "");
  const k = t.match(/(\d{1,2})\s*[- ]?\s*(?:kamers?\b|kamer(?=[a-z])|rooms?\b)/i);
  if (k) return Number(k[1]);
  const s = t.match(/(\d{1,2})\s*(?:slaapkamers?|bedrooms?)\b/i);
  return s ? Number(s[1]) + 1 : null;
}
function typeUit(t) {
  if (/\bstudio\b/.test(t)) return "Studio";
  if (/\b(kamer te huur|studentenkamer|room for rent)\b/.test(t) || /^kamer\b/.test(t) || /(?<![\d-]\s?)\bkamer\b(?!\s?-?appartement)/.test(t)) return "Kamer";
  if (/(?<!\b(?:living|dining|guest|sitting|laundry|storage)\s)\broom\s+(?:in|with|available|nearby|near|at|\d{1,2}\s?m)\b|\btype room\b|^room\b|-\s*room \d+\b/.test(t)) return "Kamer";
  if (/\b(appartement(en)?|apartments?|flat|bovenwoning|benedenwoning|maisonnette|penthouse|portiekwoning|galerijflat|loft)\b/.test(t) || /\d\s*-?\s*kamerappartement/.test(t)) return "Appartement";
  if (/\b(woonhuis|eengezinswoning|tussenwoning|hoekwoning|hoekhuis|rijtjeshuis|twee-onder-een-kap|herenhuis|vrijstaand[a-z]*|geschakeld[a-z]*|villa|house|huis|bungalow|boerderij)\b/.test(t)) return "Huis";
  return "";
}
function bepaalType(kop, tekst2 = "") {
  const uitKop = typeUit(String(kop || "").toLowerCase());
  if (uitKop) return uitKop;
  const t = String(tekst2 || "").toLowerCase();
  if (/\b(studentenkamer|kamer te huur|room for rent)\b/.test(t)) return "Kamer";
  const m = t.match(/\b(studio|appartement(?:en)?|apartments?|flat|bovenwoning|benedenwoning|maisonnette|penthouse|portiekwoning|galerijflat|loft|woonhuis|eengezinswoning|tussenwoning|hoekwoning|hoekhuis|rijtjeshuis|twee-onder-een-kap|herenhuis|vrijstaand[a-z]*|geschakeld[a-z]*|villa|bungalow|boerderij)\b/);
  return m && typeUit(m[1]) || "Woning";
}
function bepaalOplevering(tekst2) {
  const t = String(tekst2 || "").toLowerCase();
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
var WISSELT = /^(skip|take|page|pagina|paged|offset|limit|sort|sortby|sort_by|order|orderby|dir|forsaleorrent|moveunavailable\w*|returnurl|sid|session\w*|phpsessid|nocache|_|ts|timestamp)$/i;
function vasteUrl(url) {
  const u = new URL(canonieleUrl(url));
  for (const k of [...u.searchParams.keys()]) if (WISSELT.test(k)) u.searchParams.delete(k);
  if (/\/[^/]*\d{4,}[^/]*\/\d{13,}\/?$/.test(u.pathname)) u.pathname = u.pathname.replace(/\/\d{13,}\/?$/, "");
  u.pathname = u.pathname.replace(/^\/(?:nl|en|en-gb|en-us|nl-nl)(?=\/.+)/i, "").replace(/\/([^/]+)(?:\/\1)+(?=\/)/g, "/$1");
  return u.href;
}
function idVoor(url) {
  return createHash("sha1").update(vasteUrl(url)).digest("hex").slice(0, 16);
}
var letters = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
function dubbelSleutel(w) {
  const t = letters(w.titel), s = letters(w.stad);
  if (!t || !s) return "";
  if (/\d/.test(w.titel)) return t + "|" + s + "|" + w.huur;
  return w.m2 ? [w.bron, t, s, w.huur, w.m2].join("|") : "";
}
var GOEDKOOP_MAG = /(gapph|livable|ad-?hoc|interveste|leegstand|anti-?kraak|tijdelijk|camelot|villex|alvast|vastgoedbescherm|zwerfkei|prevenda|monoma)/i;
function verdachtePrijs(w) {
  if (GOEDKOOP_MAG.test(w.url)) return false;
  if (w.huur > 2500 && w.type === "Kamer" || w.huur > 4500 && (w.type === "Studio" || /[\/-](studio|kamer|room)-/i.test(w.url))) return true;
  if (w.type === "Woning" && !w.kamers && w.m2 >= 20 && w.huur / w.m2 < 8) return true;
  return w.huur < 300 && w.type !== "Kamer" || w.huur < 200 || w.m2 >= 45 && w.huur / w.m2 < (/huur|rent/i.test(w.url) ? 4.2 : 6);
}
var schoon = (s, max) => String(s || "").replace(/\s+/g, " ").trim().slice(0, max);
var grootte = (type, m2) => type === "Studio" && m2 > 75 || type === "Kamer" && m2 > 60 ? "Woning" : m2 && m2 <= 15 && /^(Woning|Appartement|Huis)$/.test(type) ? "Kamer" : type;
var klopt = (m2, huur) => m2 && huur / m2 > 120 ? null : m2;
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
  if (!huur || huur < 150 || huur > 15e3 || huur === 1234) return null;
  if (/\b(per nacht|per night|p\.p\.p\.n)|\/\s?(night|nacht)\b/i.test(ruw.tekst || "")) return null;
  if (/\b(per week|per weekend|midweek|p\/w)\b|\/\s?week\b/i.test(ruw.tekst || "") && !/per maand|p\/m|p\.\s?m\.|per month|\/\s?(mnd|maand|month)/i.test(ruw.tekst || "")) return null;
  const pad = "/" + padStukken(url).join("/");
  const m2 = klopt(ruw.m2 != null ? Math.round(Number(ruw.m2)) || null : parseOppervlak(ruw.oppervlakTekst || alles), huur);
  if (geenWoning({ url, titel: ruw.titel, tekst: ruw.tekst, huur, m2 })) return null;
  let titel = schoon(nettoTitel(ruw.titel) || ruw.titel, 120);
  if (!titel || /^(bekijk|lees meer|meer info|meer informatie|details|klik hier)\b/i.test(titel)) {
    const slug = (pad.split("/").filter(Boolean).pop() || "").replace(/[-_]+/g, " ").replace(/\b[0-9a-f]{16,}\b/g, "").trim();
    titel = schoon(slug.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()), 120);
  }
  if (!titel || /^(ons|onze|hulp nodig|bereken|waarom|over ons|welkom)\b/i.test(titel)) return null;
  if (/\b(verhuurd|aangehuurd|verkocht|onder optie|onder bod|bezichtiging vol|rented|under option|under offer)\b/i.test(alles)) return null;
  const postcode = (alles.match(/\b(\d{4})\s?([A-Z]{2})\b/) || [])[0] || ruw.postcode || "";
  const opgegeven = schoon(ruw.stad, 60);
  const stad = opgegeven && (kenPlaats(opgegeven, 2) || opgegeven) || bepaalStad({ titel: ruw.titel || "", tekst: ruw.tekst || "", url, bronStad: bron.stad || "", pagina: ruw.pagina === true });
  return herzie({
    id: idVoor(url),
    url,
    titel: netteTitel(titel, stad, url) || titel,
    stad,
    wijk: schoon(ruw.wijk, 60),
    postcode: schoon(postcode, 7),
    huur,
    m2,
    kamers: ruw.kamers != null ? Math.round(Number(ruw.kamers)) || null : parseKamers(ruw.kamersTekst || alles),
    type: grootte(bepaalType((ruw.titel || titel) + " " + url, ruw.tekst), m2),
    oplevering: bepaalOplevering(alles),
    bron: bron.naam
  }, bron);
}
var noemt = (waar, stad) => {
  const k = (s) => platte(String(s).toLowerCase()).replace(/[^a-z0-9]+/g, " ");
  const t = " " + k(waar) + " ";
  return t.includes(" " + k(stad).trim() + " ") || Object.entries(ANDERS).some(([a, b2]) => b2 === stad && t.includes(" " + k(a).trim() + " "));
};
function herzie(w, bron = {}) {
  if (!w || !w.url || geenWoning({ url: w.url, titel: w.titel, huur: w.huur, m2: w.m2, type: w.type })) return null;
  const oud = /\d{2}|furnished|omschrijving|^nederland\b|te huur|\bbedden\b|\bkamers?\b/i.test(w.stad || "") ? "" : w.stad || "";
  let stad = oud && kenPlaats(oud, 2) || bepaalStad({ titel: w.titel, url: w.url, bronStad: oud || bron.stad || "" }) || oud;
  if (stad && !noemt(w.titel + " " + w.url, stad)) {
    const staart = kenPlaats((String(w.titel).replace(/[\s·•|–—-]+$/, "").match(/,\s*([^,]{4,40})$/) || [])[1] || "", 4), link = plaatsInSlug(padStukken(w.url).pop() || "");
    if (staart && noemt(w.url, staart)) stad = staart;
    else if (link && link.length >= 4 && /^[^/]*\b(woning|object|huurwoning|property)\b/i.test(padStukken(w.url).slice(0, -1).join(" "))) stad = link;
  }
  const kamer = /\b(room|kamer)\s*\d+[a-z]?$/i.test(w.titel || "") && w.m2 > 60 && w.huur < 1100;
  const m2 = kamer ? null : klopt(w.m2, w.huur);
  let type = kamer ? "Kamer" : grootte(w.type, m2);
  if (type === "Woning" && m2 && m2 <= 20) type = "Kamer";
  let kamers = w.kamers > 0 && w.kamers <= 12 ? w.kamers : null;
  if (!kamers && (m2 && m2 <= 28 || type === "Kamer")) kamers = 1;
  const titel = netteTitel(w.titel, stad, w.url) || w.titel;
  return { ...w, stad, m2, type, kamers, titel: rareTitel(titel, w.url) || /^(woonruimte|woning|huis|appartement|studio|kamer|bekijken?|details?)$/i.test(titel) ? stad ? `${type === "Woning" ? "Woonruimte" : type} in ${stad}` : "Huurwoning" : titel };
}

// src/nakijken.mjs
import * as cheerio2 from "cheerio";
var WONEN = ["slaapkamer", "woonkamer", "badkamer", "keuken", "woonoppervlak", "gebruiksoppervlakte wonen", "doucheruimte", "douche", "huisdieren", "huurtoeslag", "eengezinswoning", "appartement", "woonruimte", "studentenkamer", "bedroom", "bathroom", "living room", "kitchen", "living area", "apartment", "shower"];
var WERKEN = ["bedrijfsruimte", "bedrijfspand", "bedrijfshal", "bedrijfsunit", "bedrijventerrein", "bedrijvenpark", "bedrijfsverzamel", "kantoorruimte", "kantoorpand", "kantoorunit", "kantorenpark", "winkelruimte", "winkelpand", "praktijkruimte", "horeca", "opslagruimte", "opslagbox", "opslagunit", "garagebox", "parkeerplaats", "parkeerplek", "stallingsplaats", "overheaddeur", "detailhandel", "showroom", "loods", "werkplaats", "bestemmingsplan", "verkoopvloer", "v.v.o", "b.v.o", "excl. btw", "exclusief btw", "excl btw", "te vermeerderen met btw", "omzetbelasting", "per jaar", "office space", "retail"];
var ZWAK = /* @__PURE__ */ new Set(["parkeerplaats", "parkeerplek", "horeca", "opslagruimte", "werkplaats", "bestemmingsplan", "detailhandel", "per jaar", "bedrijventerrein", "loods", "retail", "showroom"]);
function leesPagina(html, titel = "", huur = null) {
  const $ = cheerio2.load(html);
  const kop = [$("title").first().text(), $('meta[name="description"]').attr("content") || "", $("h1").first().text()].join(" ");
  $("script,style,noscript,svg,template,nav,header,footer,aside,form,select").remove();
  $("a").each((_, a) => {
    if ($(a).text().trim().length < 60) $(a).remove();
  });
  $("br,p,div,li,td,th,dt,dd,span,h1,h2,h3,h4").append(" ");
  const tekst2 = (kop + " " + $("body").text()).replace(/\s+/g, " ").slice(0, 12e3);
  const laag = tekst2.toLowerCase();
  const woon = WONEN.filter((w) => laag.includes(w)).length, werkend = WERKEN.filter((w) => laag.includes(w)), werk = werkend.length;
  const sterk = werkend.some((w) => !ZWAK.has(w)) || huur != null && huur < 450;
  const kopZakelijk = /\b(bedrijfs(ruimte|pand|hal|unit)|kantoor(ruimte|pand|unit)|winkel(ruimte|pand)|praktijkruimte|garagebox|parkeerplaats|opslag(ruimte|box))/i.test(kop);
  let soort = "onbekend";
  if (woon === 0 && werk >= 1 && sterk || werk >= 4 && werk > woon || kopZakelijk && woon <= 2) soort = "zakelijk";
  else if (woon >= 1) soort = "woning";
  const getal2 = (re) => {
    const m = tekst2.match(re);
    return m ? Number(m[1]) : null;
  };
  let kamers = getal2(/\b(?:aantal kamers|kamers|number of rooms|rooms)\s*:?\s*(\d{1,2})\b/i) ?? getal2(/\b(\d{1,2})\s*-?\s*kamer(?:s\b|\s?-?\s?(?:appartement|woning))/i);
  if (kamers == null) {
    const s = getal2(/\b(?:aantal slaapkamers|slaapkamers|bedrooms)\s*:?\s*(\d{1,2})\b/i) ?? getal2(/\b(\d{1,2})\s*(?:slaapkamers?|bedrooms?)\b/i);
    if (s != null) kamers = s + 1;
  }
  const m2 = getal2(/\b(?:woonoppervlakte?|gebruiksoppervlakte?(?: wonen)?|living area|woonopp\.?|oppervlakte?)\s*:?\s*(?:ca\.?|circa|±)?\s*(\d{1,4})(?:[.,]\d+)?\s*m/i);
  const kenmerk = (tekst2.match(/\b(?:soort (?:woning|object|bouw|appartement)|type (?:woning|object)|woningtype|objecttype|property type)\s*:?\s*(.{3,40})/i) || [])[1] || "";
  const uitKop = bepaalType(titel + " " + kop + " " + kenmerk);
  return { soort, type: uitKop !== "Woning" ? uitKop : bepaalType("", tekst2.slice(0, 2500)), kamers: kamers > 0 && kamers <= 20 ? kamers : null, m2: m2 >= 8 && m2 <= 1500 ? m2 : null, waar: (kop + " " + tekst2.slice(0, 1200)).slice(0, 1800) };
}
var MAAND = /^\s*(?:[,.]\d\d)?(?:,?\s?-{1,2})?\s*(?:(?:excl\.?|incl\.?|exclusief|inclusief|netto|kaal|all-?in|\(.{0,20}\))\s*)*(?:p\s?\/\s?(?:maand|mnd)\b|p\.?\s?\/?\s?m\b\.?|per maand|\/\s?(?:mnd|maand|month|mo)\b|per month|pcm|a month)/i;
var HUURNAAM = /\b(huurprijs|kale huur|huursom|maandhuur|huur|rental price|monthly rent|rent|price|prijs)\b[^€]{0,40}$/i;
var ANDERS2 = /\b(vve|v\.v\.e|servicekosten|service costs?|bijdrage|erfpacht|canon|stookkosten|energie(kosten)?|borg(som)?|waarborgsom|deposit|parkeer[a-z]*|parking|administratie[a-z]*|g\/w\/l|gas|water|internet|gemeente[a-z]*|reservefonds|maandlast(en)?|hypotheek|huurtoeslag|inkomen[a-z]*|income|korting|max(imaal|imale)?|minimaal|liberalisatiegrens|huurgrens)\b[^€]{0,45}$/i;
var GRENZEN = /* @__PURE__ */ new Set([713, 740, 764, 808, 879, 880, 900, 932, 933, 959, 960, 1157, 1158, 1184, 1185, 1228, 1263]);
var GRENS_CENTEN = /^(808[.,]06|879[.,]66|900[.,]07|932[.,]93|1[.,]?157[.,]95|1[.,]?184[.,]82|1[.,]?228[.,]07)/;
var KOOP = /(?<![a-z])k\.\s?k\.(?![a-z])|(?<![a-z])v\.\s?o\.\s?n\.(?![a-z])|\b(?:kosten koper|vrij op naam|vraagprijs|koopprijs|koopsom|te koop|for sale|koopwoning)\b/i;
var HUUR = /\b(te huur|for rent|to let|huurwoning|huurappartement|huurprijs|kale huur|huurtermijn|huurperiode|waarborgsom|rental price|minimum rental|verhuurder|huurovereenkomst|huurcontract)\b/i;
var WEG = /\b(verhuurd|aangehuurd|onder optie|verkocht|rented(?: out)?|under option|niet (?:meer )?beschikbaar|no longer available|gereserveerd|reserved)\b/i;
var HUURLINK = /(^|[\/_-])(huur|huren|te-huur|huurwoning(en)?|huuraanbod|rent|rental|rentals|for-rent|to-let)([\/_-]|$)/i;
function huurInTekst(tekst2) {
  let zwak = null;
  for (const m of String(tekst2 || "").matchAll(BEDRAG)) {
    const n = parsePrijs("\u20AC " + m[1]);
    if (!n || n < 200 || n > 15e3 || n === 1234) continue;
    const voor = tekst2.slice(Math.max(0, m.index - 60), m.index);
    if (GRENS_CENTEN.test(m[1]) && !/\b(huurprijs|kale huur)\s*:?\s*$/i.test(voor)) continue;
    const na = tekst2.slice(m.index + m[0].length, m.index + m[0].length + 45);
    if (ANDERS2.test(voor) && !/\bhuurprijs\b[^€]{0,20}$/i.test(voor)) continue;
    if (HUURNAAM.test(voor) || MAAND.test(na)) return n;
    zwak ??= n;
  }
  return zwak ? -zwak : null;
}
var WEG_LABEL = /^(?:(?:reeds|al|is|helaas)\s+)?(?:verhuurd(?:\s+o\.?\s?v\.?)?|aangehuurd|onder optie|onder bod|verkocht(?:\s+o\.?\s?v\.?)?|rented(?:\s+out)?|let agreed|under option|under offer|sold|gereserveerd|reserved|niet (?:meer )?beschikbaar|not available|no longer available|unavailable)\s*[!.]?$/i;
var WEG_WOORD = /verhuurd|aangehuurd|onder\s*(?:optie|bod)|verkocht|rented|under\s*(?:option|offer)|let\s*agreed|\bsold\b|gereserveerd|(?<!rights )reserved|niet\s*(?:meer\s*)?beschikbaar|not\s*available|no\s*longer|unavailable/i;
var VRIJ_LABEL = /^(?:beschikbaar|available|vrij)\s*[!.]?$/i;
var STATUS_TEKST = /\b(?:status|beschikbaarheid|availability)\s*:?\s*(?:reeds\s+)?(?:verhuurd|aangehuurd|onder optie|onder bod|verkocht|rented|under option|under offer|gereserveerd|niet (?:meer )?beschikbaar|not available|unavailable)\b/i;
var ANDER_BLOK = /(related|similar|vergelijkbaar|gerelateerd|aanbevolen|suggest|recent|latest|sidebar|widget|legend|filter|search|zoek|menu|footer|breadcrumb)/i;
var bevat = (op, el) => {
  for (let x = el; x; x = x.parent) if (x === op) return true;
  return false;
};
var padVan = (href, basis) => {
  try {
    return new URL(href, basis).pathname.toLowerCase().replace(/\/+$/, "").split("/").filter(Boolean);
  } catch {
    return null;
  }
};
function isWeg(html, url = "https://x.invalid/a/b") {
  if (!WEG_WOORD.test(html)) return false;
  const $ = cheerio2.load(html);
  const kop = [$("h1").first().text(), $('meta[property="og:title"]').attr("content") || "", $("title").first().text()].join(" ");
  if (/\b(verhuurd|onder optie|onder bod|verkocht|rented out|under option|under offer)\b/i.test(kop)) return true;
  $("script,style,noscript,svg,template,nav,footer,aside,form,select,button").remove();
  const h1 = $("h1").first().get(0) || null;
  $("[class],[id]").each((_, el) => {
    if (/^(html|body|main|article)$/.test(el.name)) return;
    if (/(^|[\s_-])(related|similar|vergelijkbare?|gerelateerde?|aanbevolen|recente?|latest|sidebar)([\s_-]|$)/i.test((el.attribs.class || "") + " " + (el.attribs.id || "")) && !(h1 && bevat(el, h1))) $(el).remove();
  });
  const hier = padVan(url, url) || [], ouder = hier.slice(0, -1).join("/");
  const andereWoning = (el) => {
    let ja = false;
    $(el).find("a[href]").add($(el).filter("a[href]")).each((_, a) => {
      const st = padVan(a.attribs.href, url);
      if (!st || !st.length || st.join("/") === hier.join("/") || /status|label/.test(st.join("/"))) return;
      const laatste = st[st.length - 1];
      if (st.slice(0, -1).join("/") === ouder && (ouder ? /[-\d]/.test(laatste) : /\d/.test(laatste) || laatste.split("-").length > 3)) {
        ja = true;
        return false;
      }
    });
    return ja;
  };
  let weg = 0, vrij = 0;
  $("span,div,p,a,li,td,dd,strong,b,em,small,label,h2,h3,h4,h5,figcaption,i").each((_, el) => {
    if ($(el).children().length > 2) return;
    const t = $(el).text();
    if (t.length > 60) return;
    const s = t.replace(/\s+/g, " ").trim(), isW = WEG_LABEL.test(s);
    if (!isW && !VRIJ_LABEL.test(s)) return;
    const link = $(el).closest("a[href]").attr("href");
    if (link) {
      const st = padVan(link, url);
      if (st && st.join("/") !== hier.join("/") && !/status|label/.test(st.join("/"))) return;
    }
    if (el.children.some((k) => k.type === "tag" && (WEG_LABEL.test($(k).text().replace(/\s+/g, " ").trim()) || VRIJ_LABEL.test($(k).text().replace(/\s+/g, " ").trim())))) return;
    let op = el, eigen = true;
    for (let i = 0; i < 7 && op && op.type === "tag" && op.name !== "body"; i++, op = op.parent) {
      if (h1 && bevat(op, h1)) break;
      if (ANDER_BLOK.test((op.attribs.class || "") + " " + (op.attribs.id || "")) || andereWoning(op)) {
        eigen = false;
        break;
      }
    }
    if (!eigen) return;
    if (isW) weg++;
    else vrij++;
  });
  if (weg && !vrij) return true;
  $("br,p,div,li,td,th,dt,dd,span,h1,h2,h3,h4").append(" ");
  return STATUS_TEKST.test($("body").text().replace(/\s+/g, " ").slice(0, 4e4));
}
var KOOP_STERK = /(?<![a-z])k\.\s?k\.(?![a-z])|(?<![a-z])v\.\s?o\.\s?n\.(?![a-z])|\b(?:kosten koper|vrij op naam|vraagprijs|koopprijs|koopsom|asking price|bieden vanaf|nu te koop|verkocht)\b/i;
var HUUR_STERK = /\b(te huur|for rent|to let|huurprijs|kale huur|huursom|maandhuur|huurwoning|huurappartement|rental price|monthly rent|huur per maand|huurperiode|huurtermijn|huurovereenkomst|rent per month)\b/i;
function huurBewijs(html, w) {
  const $ = cheerio2.load(html);
  const kop = [$("h1").first().text(), $('meta[property="og:title"]').attr("content") || "", $("title").first().text(), $('meta[name="description"]').attr("content") || ""].join(" ");
  $("script,style,noscript,svg,template,nav,footer,select,button").remove();
  const h1 = $("h1").first().get(0) || null;
  $("[class],[id]").each((_, el) => {
    if (/^(html|body|main|article)$/.test(el.name)) return;
    if (/(^|[\s_-])(related|similar|vergelijkbare?|gerelateerde?|aanbevolen|recente?|latest|menu|footer|breadcrumbs?)([\s_-]|$)/i.test((el.attribs.class || "") + " " + (el.attribs.id || "")) && !(h1 && bevat(el, h1))) $(el).remove();
  });
  $("a").each((_, a) => {
    const t = $(a).text().trim();
    if (t.length < 40 && !/€/.test(t)) $(a).remove();
  });
  $("br,p,div,li,td,th,dt,dd,span,h1,h2,h3,h4").append(" ");
  const tekst2 = (kop + " | " + $("body").text()).replace(/\s+/g, " ").slice(0, 2e4);
  let metNaam = false, los = false, groot = false, eigen = 1e9;
  const bedragen = [...tekst2.matchAll(BEDRAG)].map((m) => [m[1], m.index, m[0].length]);
  for (const m of tekst2.matchAll(/(?<![\d.,])(?<!€\s?)(\d{1,2}[.,]\d{3}|\d{3,4})(?:,-|[.,]\d{2})?(?=\s*(?:€|euro\b|p\/m|p\/maand|p\.\s?m\.|per maand|per month|pcm))/gi)) bedragen.push([m[1], m.index, m[0].length]);
  const grote = [];
  for (const [getal2, plek, lang] of bedragen) {
    const kaal2 = Number(getal2.replace(/\s/g, "").replace(/[.,]+$/, "").replace(/[.,]\d{1,2}$/, "").replace(/[.,]/g, ""));
    const voor = tekst2.slice(Math.max(0, plek - 60), plek), na = tekst2.slice(plek + lang, plek + lang + 45);
    if (kaal2 >= 5e4 && !/inkomen|income|salaris|salary|verdien|jaar|year|borg|garant/i.test(voor)) grote.push(plek);
    if (Math.abs(kaal2 - w.huur) > 1) continue;
    if (ANDERS2.test(voor) && !/\b(huurprijs|kale huur|huur|rent)\b[^€]{0,20}$/i.test(voor)) continue;
    if (HUURNAAM.test(voor) || MAAND.test(na)) {
      metNaam = true;
      eigen = Math.min(eigen, plek);
    } else los = true;
  }
  const tot = Math.min(9e3, metNaam ? eigen + 600 : 9e3);
  groot = grote.some((p) => p < tot);
  const koop = KOOP_STERK.test(tekst2.slice(0, tot).replace(/\bverkocht\b(?=\?|[^.]{0,20}\?)/gi, "")) || groot, huur = HUUR_STERK.test(tekst2);
  const link = HUURLINK.test((() => {
    try {
      return new URL(w.url).pathname;
    } catch {
      return "";
    }
  })());
  if (koop) return metNaam && (huur || link || w.huur >= 1e3) ? "ja" : "nee";
  if (metNaam) return "ja";
  if (los && (huur || link)) return "ja";
  return "onbekend";
}
function paginaDatum(html) {
  let nieuwste = 0;
  const neem = (s) => {
    const t = Date.parse(s);
    if (t > 0 && t > nieuwste && t < Date.now() + 864e5) nieuwste = t;
  };
  for (const m of String(html || "").matchAll(/<meta\b[^>]*(?:property|name|itemprop)=["'](?:article:(?:modified|published)_time|og:updated_time|datemodified|datepublished|date)["'][^>]*>/gi)) {
    const c = m[0].match(/content=["']([^"']+)["']/i);
    if (c) neem(c[1]);
  }
  for (const m of String(html || "").matchAll(/"(?:dateModified|datePublished|datePosted|uploadDate)"\s*:\s*"([^"]{8,40})"/g)) neem(m[1]);
  return nieuwste;
}
function leesWoning(html, url) {
  const $ = cheerio2.load(html);
  const meta = (n) => $(`meta[property="${n}"],meta[name="${n}"]`).first().attr("content") || "";
  const schoon2 = (t) => String(t || "").replace(/\s+/g, " ").trim();
  const h1 = schoon2($("h1").first().text()), og = schoon2(meta("og:title")), kopTitel = schoon2($("title").first().text());
  const omschrijving = schoon2(meta("description") + " " + meta("og:description")).slice(0, 600);
  const eigen = uitJsonLd($, url, true).find((r) => r.huur >= 200 && r.huur <= 15e3 && r.huur !== 1234) || null;
  const basis = leesPagina(html, h1);
  const status = $("[class*=status],[class*=label],[class*=badge],[class*=ribbon],[class*=availab]").slice(0, 12).text().replace(/\s+/g, " ").slice(0, 400);
  $("script,style,noscript,svg,template,nav,footer,form,select").remove();
  $("a").each((_, a) => {
    if ($(a).text().trim().length < 40 && !/€/.test($(a).text())) $(a).remove();
  });
  $("br,p,div,li,td,th,dt,dd,span,h1,h2,h3,h4").append(" ");
  const tekst2 = $("body").text().replace(/\s+/g, " ").trim().slice(0, 9e3);
  const kop = h1 + " " + og + " " + kopTitel + " " + omschrijving;
  if (isWeg(html, url) || WEG.test(h1 + " " + og + " " + status) || /\b(?:status|beschikbaarheid|availability)\s*:?\s*(?:verhuurd|onder optie|verkocht|rented|under option|gereserveerd)/i.test(tekst2) || /^.{0,250}\b(?:verhuurd|verkocht|onder optie|rented out)\b/i.test(tekst2)) return { reden: "verhuurd" };
  if (basis.soort === "zakelijk") return { reden: "zakelijk" };
  const huurlink = HUURLINK.test(new URL(url).pathname);
  const groot = [...(kop + " " + tekst2.slice(0, 3500)).matchAll(/€\s*(\d[\d.,]*)/g)].some((m) => Number(m[1].replace(/[.,]\d{2}$/, "").replace(/[.,]/g, "")) >= 5e4);
  if (!huurlink && (groot || KOOP.test(kop + " " + status + " " + tekst2.slice(0, 1500)) && !/\b(te huur|for rent|huurprijs)\b/i.test(kop + " " + status + " " + tekst2.slice(0, 1500)))) return { reden: "koop" };
  if (!huurlink && !eigen && !HUUR.test(kop + " " + status + " " + tekst2)) return { reden: "geen-huur" };
  let huur = eigen && !groot ? eigen.huur : huurInTekst(tekst2) ?? huurInTekst(omschrijving);
  if (huur < 0) huur = huurlink || /\bte huur|for rent\b/i.test(kop + " " + status) ? -huur : null;
  if (!huur) return { reden: "geen-prijs" };
  if (basis.soort !== "woning" && !huurlink && !eigen) return { reden: "geen-woning" };
  const site2 = new URL(url).hostname.replace(/^www\./, "").split(".")[0].replace(/[^a-z0-9]/g, "");
  const zonderNaam = (t) => t.replace(/\s+[|•–—-]\s+([^|•–—]*)$/, (heel, eind) => eind.toLowerCase().replace(/[^a-z0-9]/g, "").includes(site2.slice(0, 8)) || /\b(makelaar[a-z]*|makelaardij|vastgoed|housing|verhuur|wonen|real estate|rentals|properties)\b/i.test(eind) ? "" : heel);
  const adres2 = (t) => /\d/.test(t) || /(straat|weg|laan|plein|kade|gracht|dijk|singel|hof|park|pad|steeg|dreef|markt|boulevard)\b/i.test(t);
  const keuzes = [h1, og, kopTitel].map(zonderNaam).filter((t) => t.length >= 4 && t.length < 140);
  const titel = keuzes.find(adres2) || keuzes[0] || "";
  const plaats = (tekst2.match(/\b\d{4}\s?[A-Z]{2}\b[\s,]+[\p{L}'’ -]{2,40}/u) || [""])[0];
  return { ruw: { pagina: true, url, huur, titel, stad: eigen && eigen.stad || "", postcode: eigen && eigen.postcode || "", m2: basis.m2 ?? (eigen && eigen.m2) ?? null, kamers: basis.kamers ?? (eigen && eigen.kamers) ?? null, type: basis.type, tekst: [plaats, og, kopTitel, omschrijving.slice(0, 250), tekst2.slice(0, 500)].join(" ").replace(new RegExp(WEG.source, "gi"), " ").replace(/€\s*[\d.,]+/g, " ") } };
}

// src/sitemap.mjs
var HUUR2 = /(^|[\/_-])(huur|huren|te-huur|tehuur|huurwoning(en)?|huuraanbod|huurobject(en)?|rent|rental|rentals|for-rent|to-rent|to-let|verhuur)([\/_-]|$)/i;
var KOOP2 = /(^|[\/_-])(koop|kopen|te-koop|koopwoning(en)?|for-sale|sale|verkocht|verkoop|buy)([\/_-]|$)/i;
var WEG2 = /(^|[\/_-])(verhuurd|rented|verhuren|blog|nieuws|news|artikel(en)?|tips?|faq|kennisbank|over-ons|contact|team|vacatures?|diensten|service|privacy|voorwaarden|category|tag|author|wijk|buurt|reviews?|makelaar-in|huurprijscheck)([\/_-]|$)/i;
var OBJECT = /(^|[\/_-])(woning(en)?|woningaanbod|objects?|objecten|propert(y|ies)|aanbod|listings?|huis|huizen|house|houses|apartments?|appartement(en)?|units?|residences?|accommodations?|kamers?|rooms?|studios?)([\/_-]|$)/i;
var KIND_JA = /(huur|rent|woning|object|propert|aanbod|listing|house|huis|huizen|vastgoed|estate|unit|accommod|residen|appart|apart|kamer|room)/i;
var KIND_NEE = /(koop|sale|bedrijf|commerc|kantoor|post-|page-|pagina|category|categor|tag|author|image|video|news|nieuws|blog|team|medewerker|review|faq|vacature|job|taxonom|elementor|attachment|product|location|wijk|project_type|_type|_status|_feature|_city|feature|agent|kennis)/i;
var STRAATDEEL = /(straat|weg|laan|plein|kade|gracht|dijk|singel|hof|park|pad|steeg|dreef|ring|markt|baan|plantsoen|haven|wal|boulevard)(-|_|$|\d)/i;
var tekst = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").trim();
function leesSitemap(xml) {
  const uit2 = { index: [], paginas: [] };
  const s = String(xml || "");
  for (const m of s.matchAll(/<(sitemap|url)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const loc = (m[2].match(/<loc[^>]*>([\s\S]*?)<\/loc>/i) || [])[1];
    if (!loc) continue;
    const datum = ((m[2].match(/<lastmod[^>]*>([\s\S]*?)<\/lastmod>/i) || [])[1] || "").trim();
    (m[1].toLowerCase() === "sitemap" ? uit2.index : uit2.paginas).push({ url: tekst(loc), datum });
    if (uit2.paginas.length > 6e4) break;
  }
  return uit2;
}
function kiesDeel(index, max = 3) {
  const naam = (u) => {
    try {
      return new URL(u).pathname.split("/").pop();
    } catch {
      return "";
    }
  };
  const score = (x) => {
    const n = naam(x.url);
    return (/(huur|rent)/i.test(n) ? 4 : 0) + (KIND_JA.test(n) ? 2 : 0) - (KIND_NEE.test(n) ? 5 : 0);
  };
  const rij = index.map((x, i) => ({ ...x, s: score(x), i })).filter((x) => x.s >= 0 && !/\.gz$/i.test(x.url));
  const goed = rij.filter((x) => x.s > 0);
  return (goed.length ? goed : rij.slice(0, 2)).sort((a, b2) => b2.s - a.s || (b2.datum || "").localeCompare(a.datum || "") || b2.i - a.i).slice(0, max).map((x) => x.url);
}
function woningLinks(paginas, basis, deelNaam = "") {
  const host = new URL(basis).host;
  const huur = [], open = [];
  const deelHuur = /(huur|rent)/i.test(deelNaam);
  for (const p of paginas) {
    let u;
    try {
      u = new URL(p.url, basis);
    } catch {
      continue;
    }
    if (!zelfdeSite(u.host, host)) continue;
    const st = padStukken(u.href);
    if (!st.length || st.length > 7) continue;
    const pad = st.join("/"), laatste = st[st.length - 1];
    if (/\.(jpe?g|png|webp|gif|pdf|svg)$/i.test(laatste) || zakelijkPad(u.href) || WEG2.test(pad)) continue;
    if (KOOP2.test(pad) && !HUUR2.test(pad)) continue;
    const adres2 = /\d/.test(laatste) || STRAATDEEL.test(laatste) || st.length >= 3 && laatste.split("-").length >= 2;
    if (!adres2) continue;
    if (HUUR2.test(pad) || deelHuur) huur.push({ url: u.href, datum: p.datum });
    else if (OBJECT.test(st.slice(0, -1).join("/")) || OBJECT.test(laatste) || KIND_JA.test(deelNaam)) open.push({ url: u.href, datum: p.datum });
  }
  const nieuwst = (l) => l.map((x, i) => ({ ...x, i })).sort((a, b2) => (b2.datum || "").localeCompare(a.datum || "") || b2.i - a.i).map((x) => x.url);
  return { huur: nieuwst(huur), open: nieuwst(open) };
}

// src/overture.mjs
var EMMER = "https://overturemaps-us-west-2.s3.amazonaws.com";
var SOORT = "real_estate|estate_agent|property_management|apartment|housing|rental_agen|letting|landlord|realt";
var NAAM = "makelaar|makelaardij|huurwoning|woningverhuur|kamerverhuur|verhuurmakelaar|vastgoedbeheer|vastgoedmanagement|real estate|woningstichting|woningcorporatie|housing";
var GEEN = "holiday|vacation|lodging|hotel|hostel|resort|campground|storage|senior|nursing|retirement|vehicle|automotive|insurance|accountant";
var TWIJFEL = "financial_service|attorney_or_law_firm|professional_service|corporate_or_business_office";
var GRATIS = /^(gmail|googlemail|hotmail|outlook|live|msn|yahoo|icloud|me|mac|aol|ziggo|kpnmail|kpnplanet|planet|xs4all|home|upcmail|casema|chello|hetnet|telfort|tele2|solcon|zeelandnet|online|quicknet|versatel|wxs|proton|protonmail|gmx|mail|email|onsmail|caiway|kabelfoon|freeler|dds|concepts|filternet|delta|tiscali|wanadoo|zonnet|12move|orange|scarlet|telenet|skynet)\./i;
var ANDERS3 = /(taxat|taxeer|notari|hypothe|verzeker|financier|vve|vereniging|bouwkund|keuring|bouwinspect|architect|aannem|ontwikkel|develop|invest|beleg|bedrijfsmakelaar|bedrijfshuisvest|bedrijfsonroerend|kantoor|agrarisch|storage|opslag|schoonmaak|cleaning|energielabel|woonverzeker|styling|stag(e|ing)|interieur|verhuisbedrijf|verhuizing|cowork|flexwerk|vergader|makelaarsland|zelfverkoop|kadaster|gemeente|scheep|jacht|boten|machine|auto|bedrijfsovername|vakantie|recreatie|camping|bungalow)/i;
var delen = (xml, re) => [...String(xml).matchAll(re)].map((m) => m[1]);
async function nieuwsteUitgave({ fetchImpl = fetch } = {}) {
  const haal = async (q) => {
    const r = await fetchImpl(`${EMMER}/?list-type=2&${q}`, { signal: AbortSignal.timeout(3e4) });
    if (!r.ok) throw new Error("lijst " + r.status);
    return r.text();
  };
  const uitgaven = delen(await haal("prefix=release/&delimiter=/"), /<Prefix>release\/(\d{4}-\d{2}-\d{2}\.\d+)\/<\/Prefix>/g).sort();
  for (const u of uitgaven.reverse().slice(0, 3)) {
    const l = delen(await haal(`prefix=release/${u}/theme%3Dplaces/type%3Dplace/`), /<Key>([^<]+\.parquet)<\/Key>/g);
    if (l.length) return { uitgave: u, bestanden: l.map((k) => `${EMMER}/${k}`) };
  }
  return { uitgave: "", bestanden: [] };
}
function vraag(bestanden, kolommen) {
  const uit2 = `read_parquet([${bestanden.map((b2) => `'${b2.replace(/'/g, "''")}'`).join(", ")}])`;
  const heeft = (k) => kolommen.includes(k);
  const soort = ["basic_category", "taxonomy", "categories"].filter(heeft).map((k) => `coalesce(CAST(${k} AS VARCHAR), '')`).join(" || ' ' || ") || "''";
  return `SELECT names.primary AS naam, ${heeft("websites") ? "websites[1]" : "NULL"} AS site, ${heeft("emails") ? "emails[1]" : "NULL"} AS mail, addresses[1].locality AS plaats, ${heeft("basic_category") ? "basic_category" : "''"} AS soort
FROM ${uit2}
WHERE bbox.xmin BETWEEN 3.2 AND 7.3 AND bbox.ymin BETWEEN 50.7 AND 53.7 AND addresses[1].country = 'NL'
  AND (regexp_matches(lower(${soort}), '${SOORT}') OR regexp_matches(lower(coalesce(names.primary, '')), '${NAAM}')) AND NOT regexp_matches(lower(${soort}), '${GEEN}')
  AND NOT (regexp_matches(lower(${heeft("basic_category") ? "coalesce(basic_category, '')" : "''"}), '${TWIJFEL}') AND NOT regexp_matches(lower(coalesce(names.primary, '')), 'makela|huur|vastgoed|wonen|housing|estate'))
  ${heeft("operating_status") ? "AND coalesce(CAST(operating_status AS VARCHAR), 'open') <> 'permanently_closed'" : ""}
  ${heeft("confidence") ? "AND coalesce(confidence, 1) >= 0.3" : ""}`;
}
var NIETS_TE_HUUR = /(^|[.-])(bochane|dinkgreveadvies|daarlerveenzuid|aignederland|appartementamsterdam|dewillemoffices|briellebuiten|overson|lodewijkbos|haymanmedia|renewablepartners|housingdeskwageningen|makersgroep|zichtopwonen|leukstemakelaar|europe-re|surichange|horecazaakkopen|maxwonen|tuinhuiscentrum|algarvehousing|jll|deltalloyd|bpd|parktriangel)\.|office|kantoor|bedrijfspand|garagebox|boxhuur|parkeer|parking|webdesign|webmakelaar|airbnb|woningnet|kamerkampioen|wachtkamer|badkamer/i;
var bruikbareSite = (m) => !NIETS_TE_HUUR.test(m.naam) && !PLATFORM.test(m.naam);
function sitesUit(rijen) {
  const uit2 = /* @__PURE__ */ new Map();
  for (const r of rijen || []) {
    const naam = String(r.naam || "").replace(/\s+/g, " ").trim();
    let ruw = String(r.site || "").trim();
    if (!ruw && r.mail) {
      const d = String(r.mail).trim().toLowerCase().split("@")[1] || "";
      if (d && !GRATIS.test(d)) ruw = "www." + d.replace(/^www\./, "");
    }
    if (!ruw) continue;
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(ruw) ? ruw : "https://" + ruw);
    } catch {
      continue;
    }
    const host = u.hostname.toLowerCase(), kern = kernHost(host);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(kern) || NIET.test(kern) || NIET.test(naam.toLowerCase().replace(/\s+/g, "")) || ANDERS3.test(kern) || ANDERS3.test(naam) && !/(makelaa|huur|rent|wonen|housing)/i.test(naam)) continue;
    if (!uit2.has(kern)) uit2.set(kern, { naam: kern, start: `https://${host}/`, namen: /* @__PURE__ */ new Set(), plaats: r.plaats || "" });
    if (naam) uit2.get(kern).namen.add(naam);
  }
  return [...uit2.values()].map(({ namen, plaats, ...x }) => ({ ...x, titel: namenSamen([...namen], x.naam) })).sort((a, b2) => a.naam < b2.naam ? -1 : 1);
}
function namenSamen(namen, host = "") {
  const net = namen.map((n) => String(n).split(/\s+[|•·–]\s+|\s+-\s+/)[0].replace(/\s*\((.*?)\)\s*/g, " ").replace(/\s+(b\.?v\.?|v\.?o\.?f\.?)$/i, "").replace(/\s+/g, " ").trim()).filter((n) => n.length >= 2 && n.length <= 45);
  if (!net.length) return "";
  let w = net[0].split(" ");
  for (const n of net.slice(1)) {
    const v = n.split(" ");
    let i = 0;
    while (i < w.length && i < v.length && w[i].toLowerCase() === v[i].toLowerCase()) i++;
    w = w.slice(0, i);
  }
  while (w.length > 1 && /^(van|de|den|der|het|in|te|en|&|\+|-|makelaardij in|regio)$/i.test(w[w.length - 1])) w.pop();
  const t = w.join(" ").replace(/[\s,&|–-]+$/, "");
  const plat2 = (s) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const eigen = plat2(host.split(".").slice(0, -1).join(""));
  const raak = t.split(" ").some((d) => plat2(d).length >= 3 && !/^(makelaa|vastgoed|wonen|housing|verhuur|beheer|real|estate|the|van|der|den|het|bij)/.test(plat2(d)) && eigen.includes(plat2(d))) || plat2(t).length >= 4 && (eigen.includes(plat2(t)) || plat2(t).includes(eigen));
  if (!raak || /^(makelaar|makelaars|makelaardij|vastgoed|verhuur)$/i.test(t)) return "";
  return t === t.toUpperCase() && t.length > 5 ? t.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a, b2) => a + b2.toUpperCase()) : t;
}
async function haalOverture({ fetchImpl = fetch, log = console.log, duckdb = null, bestanden = null } = {}) {
  try {
    const u = bestanden ? { uitgave: "test", bestanden } : await nieuwsteUitgave({ fetchImpl });
    if (!u.bestanden.length) {
      log("Overture: geen uitgave gevonden");
      return [];
    }
    const { DuckDBInstance } = duckdb || await import("@duckdb/node-api");
    const db = await (await DuckDBInstance.create(":memory:")).connect();
    if (!bestanden) for (const q of ["INSTALL httpfs", "LOAD httpfs", "SET threads TO 12"]) {
      try {
        await db.run(q);
      } catch (e) {
        log("Overture " + q + ": " + String(e && e.message || e).slice(0, 160));
      }
    }
    const k = await db.runAndReadAll(`DESCRIBE SELECT * FROM read_parquet('${u.bestanden[0].replace(/'/g, "''")}')`);
    const kolommen = k.getRowObjects().map((r) => String(r.column_name));
    const rijen = (await db.runAndReadAll(vraag(u.bestanden, kolommen))).getRowObjects();
    const lijst2 = sitesUit(rijen);
    const tel2 = {};
    for (const r of rijen) tel2[r.soort || "?"] = (tel2[r.soort || "?"] || 0) + 1;
    log(`Overture ${u.uitgave}: ${rijen.length} bedrijven, ${lijst2.length} websites, ` + Object.entries(tel2).sort((a, b2) => b2[1] - a[1]).slice(0, 12).map(([k2, n]) => `${k2} ${n}`).join(", "));
    lijst2.uitgave = u.uitgave;
    lijst2.soorten = tel2;
    return lijst2;
  } catch (e) {
    log("Overture: " + String(e && e.message || e).slice(0, 300));
    return [];
  }
}

// src/osm.mjs
var VRAAG = `[out:json][timeout:170];
area["ISO3166-1"="NL"][admin_level=2]->.nl;
(
  nwr["office"~"estate_agent|property_management|real_estate|housing|letting|lettings"](area.nl);
  nwr["shop"="estate_agent"](area.nl);
);
out tags center;`;
var SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
var NIET = new RegExp(PLATFORM.source + "|(hypothe|verzeker|assuran|financ|advocat|notar|administrat|accountan|bouwbedrijf|aannem|bonaire|curacao|aruba|carib|caresto|tucasa|villas|smilinghost|vakantie|holiday|camping|hotel|hostel|recreatie|bungalowpark|nieuwbouw-in)", "i");
function makelaarsUit(json) {
  const uit2 = /* @__PURE__ */ new Map();
  for (const e of json && json.elements || []) {
    const t = e.tags || {};
    const lat = e.lat ?? (e.center && e.center.lat);
    if (lat != null && lat < 45) continue;
    let ruw = String(t.website || t["contact:website"] || t.url || "").split(/[;\s]/)[0].trim();
    if (!ruw) {
      const d = String(t.email || t["contact:email"] || "").toLowerCase().split("@")[1] || "";
      if (d && !/^(gmail|hotmail|outlook|live|yahoo|icloud|ziggo|kpnmail|planet|xs4all|home|hetnet|upcmail)\./.test(d)) ruw = "www." + d.trim();
    }
    if (!ruw) continue;
    let u;
    try {
      u = new URL(/^https?:\/\//i.test(ruw) ? ruw : "https://" + ruw);
    } catch {
      continue;
    }
    const host = u.hostname.toLowerCase();
    const kern = kernHost(host);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(kern) || NIET.test(kern) || NIET.test(String(t.name || "").toLowerCase().replace(/\s+/g, ""))) continue;
    if (/insurance|tax_advisor|accountant|financial/.test(String(t.office || ""))) continue;
    if (!uit2.has(kern)) uit2.set(kern, { naam: kern, start: `https://${host}/`, namen: /* @__PURE__ */ new Set(), plaats: t["addr:city"] || "" });
    if (t.name) uit2.get(kern).namen.add(String(t.name));
  }
  return [...uit2.values()].map(({ namen, ...x }) => ({ ...x, titel: namenSamen([...namen], x.naam) })).sort((a, b2) => a.naam < b2.naam ? -1 : 1);
}
async function haalMakelaars({ userAgent: userAgent2, fetchImpl = fetch, log = console.log } = {}) {
  for (const server of SERVERS) {
    try {
      const res = await fetchImpl(server, { method: "POST", headers: { "user-agent": userAgent2, "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: "data=" + encodeURIComponent(VRAAG), signal: AbortSignal.timeout(2e5) });
      if (!res.ok) {
        log(`OpenStreetMap ${new URL(server).host}: ${res.status}`);
        continue;
      }
      const j = await res.json();
      const lijst2 = makelaarsUit(j);
      log(`OpenStreetMap ${new URL(server).host}: ${(j.elements || []).length} kantoren, ${lijst2.length} websites`);
      if (lijst2.length) return lijst2;
    } catch (e) {
      log(`OpenStreetMap ${new URL(server).host}: ${e && e.name}`);
    }
  }
  return [];
}
function voegSamen(vast, extra) {
  const heb = /* @__PURE__ */ new Set();
  for (const b2 of vast) for (const u of [b2.start, ...b2.urls || []]) {
    try {
      heb.add(kernHost(new URL(u).hostname));
    } catch {
    }
  }
  const namen = new Set(vast.map((b2) => b2.naam));
  const nieuw = [];
  for (const m of extra || []) {
    const kern = kernHost(new URL(m.start).hostname);
    if (heb.has(kern) || namen.has(m.naam)) continue;
    heb.add(kern);
    nieuw.push({ naam: m.naam, start: m.start, titel: m.titel || "", actief: true, open: true });
  }
  return [...vast, ...nieuw];
}

// src/run.mjs
var KEUR = 3;
var REGELS = 4;
var JAAR = 365 * 24 * 3600 * 1e3;
var legeStaat = () => ({ woningen: {}, bronnen: {}, bijgewerkt: null });
var UUR = 36e5;
var KANS_UUR = 11;
var VERSIE = 5;
var VASTE_PADEN = ["/woningaanbod/huur", "/aanbod/woningaanbod/huur", "/huurwoningen", "/huur", "/aanbod"];
var raakt = (status) => status === "ok" || status === "ongewijzigd";
var verkeerd = (url) => zakelijkPad(url) || koopPad(url) || opPlatform(url);
var HREF_STERK = /(huuraanbod|huurwoning|woningaanbod|te-huur|tehuur|for-rent|to-rent|rentals?\b|huur-aanbod|aanbod\/huur|huren|huurobject|kamers-te|huurappartement)/i;
var HREF_ZWAK = /(aanbod|woningen|huur|propert|listings|objecten|zoeken|search|apartments|appartementen|kamers|rooms|housing|homes|units|available|beschikbaar|residences|accommodat|vastgoed)/i;
var TEKST_GOED = /(huuraanbod|huurwoningen|woningaanbod|te huur|aanbod|woningen|for rent|to rent|rentals|ik zoek|huren|find a home|properties|apartments|appartementen|kamers|rooms|available|beschikbaar|onze woningen|our homes)/i;
var HUURT = /(huur|rent)/i;
var KOOPT = /(koop|kopen|for sale|for-sale)/i;
var WEG_KAART = /\b(verhuurd|aangehuurd|onder optie|onder bod|verkocht|rented|under option|under offer)\b/i;
var NIET2 = /(verhuren|verhuur-uw|uw-woning|aanmelden|inschrijven|contact|over-ons|about|nieuws|news|blog|verkopen|verkoop|taxatie|vacature|bedrijfs|bedrijven|zakelijk|commerci|kantoor|garagebox|parkeer|login|inloggen|privacy|voorwaarden|faq|beheer|hypothe|\.(pdf|jpg|png|zip)$|^mailto:|^tel:)/i;
function aanbodLinks(html, basis, max = 5) {
  const $ = cheerio3.load(html);
  const host = new URL(basis).host;
  const score = /* @__PURE__ */ new Map();
  $("a[href]").each((_, a) => {
    const href = String($(a).attr("href") || "").trim();
    const tekst2 = $(a).text().replace(/\s+/g, " ").trim().slice(0, 80);
    if (!href || href.startsWith("#") || NIET2.test(href.replace(/^https?:\/\/[^/]+/i, "")) || NIET2.test(tekst2)) return;
    if ((KOOPT.test(href) || KOOPT.test(tekst2)) && !HUURT.test(href + " " + tekst2)) return;
    let u;
    try {
      u = new URL(href, basis);
    } catch {
      return;
    }
    if (!zelfdeSite(u.host, host) || u.pathname.split("/").filter(Boolean).length > 3 || verkeerd(u.href)) return;
    const pad = u.pathname + u.search;
    let s = 0;
    if (HREF_STERK.test(pad)) s += 3;
    else if (HREF_ZWAK.test(pad)) s += 1;
    if (TEKST_GOED.test(tekst2)) s += 2;
    if (HUURT.test(pad) && HUURT.test(tekst2)) s += 1;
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
  return [...score.entries()].sort((a, b2) => b2[1] - a[1]).slice(0, max).map(([u]) => u);
}
var GEEN_VERHUURDER = /(huurcommissie|huurtoeslag|belastingdienst|overheid|woonbond|huurders|vastgoedpro|makelaarsvereniging|huurgeschil|huurprijscheck|(auto|boot|boten|fiets|party|tent|tenten|steiger|materieel|machine|kleding|toilet|aanhanger|camper)(ver)?huur|verhuurplatform)/i;
var GEWOON_WOORD2 = /(makelaardij|makelaars?|vastgoed|verhuur|huurwoning(en)?|huren|huur|wonen|woning(en)?|housing|rentals?|rent|beheer|groep|properties|property|estate|real|bij|online|nederland|amsterdam|rotterdam|utrecht|denhaag|eindhoven|groningen|[^a-z0-9])/g;
function zelfdeBedrijf(a, b2) {
  const kaal2 = (h) => kernHost(h).split(".").slice(0, -1).join("").toLowerCase().replace(GEWOON_WOORD2, "");
  const x = kaal2(a), y = kaal2(b2);
  if (x.length < 3 || y.length < 3) return false;
  if (x === y) return true;
  const [kort, lang] = x.length < y.length ? [x, y] : [y, x];
  for (let n = kort.length; n >= 4; n--) for (let i = 0; i + n <= kort.length; i++) if (lang.includes(kort.slice(i, i + n))) return n >= Math.min(kort.length, 6);
  return false;
}
function eigenHuursite(html, basis, max = 2) {
  const $ = cheerio3.load(html);
  const host = new URL(basis).host, uit2 = /* @__PURE__ */ new Map();
  $("a[href]").each((_, a) => {
    let u;
    try {
      u = new URL(String($(a).attr("href") || "").trim(), basis);
    } catch {
      return;
    }
    if (!/^https?:$/.test(u.protocol) || zelfdeSite(u.host, host)) return;
    const kern = kernHost(u.host), tekst2 = $(a).text().replace(/\s+/g, " ").trim().slice(0, 60);
    if (NIET.test(kern) || !zelfdeBedrijf(host, u.host) || GEEN_VERHUURDER.test(kern) || NIET2.test(tekst2) || NIET2.test(u.pathname) || verkeerd(u.href)) return;
    const sterk = /(huren|huur|verhuur|rent)/i.test(kern), zwak = /\b(huren|huurwoning(en)?|huuraanbod|te huur|for rent|rentals)\b/i.test(tekst2);
    if (!sterk && !zwak) return;
    const s = (sterk ? 2 : 0) + (zwak ? 1 : 0);
    if (!uit2.has(kern) || uit2.get(kern).s < s) uit2.set(kern, { url: u.href, s });
  });
  return [...uit2.values()].sort((a, b2) => b2.s - a.s).slice(0, max).map((x) => x.url);
}
var padSleutel = (u) => {
  try {
    return new URL(u).pathname.toLowerCase().replace(/^\/(nl|en)(?=\/)/, "").replace(/\/+$/, "");
  } catch {
    return u;
  }
};
function kijkmerk(html) {
  const s = String(html || "").replace(/<select[\s\S]*?<\/select>/gi, "").replace(/<option[^>]*>[^<]*/gi, "");
  let h = 0, k = 0;
  for (const m of s.replace(/&euro;|&#8364;|&#x20ac;/gi, "\u20AC").matchAll(/€\s*(\d[\d.,]*)/g)) {
    const n = Number(m[1].replace(/[.,]\d{2}$/, "").replace(/[.,]+/g, ""));
    if (n >= 250 && n <= 9e3) h++;
    else if (n > 4e4) k++;
  }
  const kaal2 = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
  return { h, k, js: kaal2 < 700 || /id="(__next|__nuxt|root|app)"[^>]*>\s*<\/div>/i.test(s) };
}
async function runScrape({ bronnen: bronnen2, opslag: opslag2, fetcher: fetcher2, budgetMs = 22e3, bewaarDagen = 14, maxWoningen = 5e3, gelijktijdig = 1, minBronIntervalMs = 0, nakijken = 12, diep = 15, fase: fase2 = "alles", aanvullen = true, now = () => Date.now(), opNul = null }) {
  const start = now();
  const staat2 = await opslag2.laad() || legeStaat();
  staat2.woningen ||= {};
  staat2.bronnen ||= {};
  const nieuw = [];
  const verslag = [];
  const volgorde = new Map(bronnen2.map((b2, i) => [b2.naam, i]));
  const actief = new Map(bronnen2.filter((b2) => b2.actief).map((b2) => [b2.naam, b2]));
  const voor = {}, na = {}, eerst = {};
  let geschrapt = 0;
  const bekendVoor = new Map(Object.values(staat2.woningen).map((w) => [idVoor(w.url), { eerstGezien: w.eerstGezien, melden: w.melden, ...w.wacht ? { wacht: true } : { wacht: void 0 } }]));
  for (const [id, w] of Object.entries(staat2.woningen)) {
    voor[w.bron] = (voor[w.bron] || 0) + 1;
    if (!eerst[w.bron] || w.eerstGezien < eerst[w.bron]) eerst[w.bron] = w.eerstGezien;
    const vandaan = (staat2.bronnen[w.bron] || {}).gevondenUrl;
    const beter = !actief.has(w.bron) || vandaan && verkeerd(vandaan) ? null : herzie(w, actief.get(w.bron));
    if (beter) {
      const vast = idVoor(beter.url);
      if (vast !== id) {
        const al = staat2.woningen[vast];
        delete staat2.woningen[id];
        beter.id = vast;
        if (al) {
          if (al.eerstGezien < beter.eerstGezien) Object.assign(beter, { eerstGezien: al.eerstGezien, melden: al.melden });
          if (al.laatstGezien > beter.laatstGezien) Object.assign(beter, { laatstGezien: al.laatstGezien, url: al.url });
        }
      }
      staat2.woningen[beter.id] = beter;
      na[w.bron] = (na[w.bron] || 0) + 1;
    } else {
      delete staat2.woningen[id];
      geschrapt++;
    }
  }
  for (const [naam, info] of Object.entries(staat2.bronnen)) {
    if (info.basis && !info.sinds && eerst[naam]) info.sinds = Date.parse(eerst[naam]) || 0;
    if (info.gevondenUrl && verkeerd(info.gevondenUrl) || voor[naam] && !na[naam]) {
      delete info.gevondenUrl;
      delete info.basis;
      info.paginas = {};
    }
    if (staat2.versie !== VERSIE) {
      info.paginas = {};
      delete info.ontdekNa;
      delete info.missers;
      delete info.diepNa;
      delete info.kans;
      delete info.extra;
      delete info.extraNa;
      if (info.gevondenUrl) {
        delete info.gevondenUrl;
        delete info.basis;
      }
      if (info.kaart) {
        delete info.kaart;
        delete info.basis;
        for (const [id, w] of Object.entries(staat2.woningen)) if (w.bron === naam) {
          delete staat2.woningen[id];
          geschrapt++;
        }
      }
    }
  }
  staat2.versie = VERSIE;
  if (staat2.keur !== REGELS) {
    const dag = Math.floor(now() / (24 * UUR));
    for (const w of Object.values(staat2.woningen)) if (w.dicht) {
      delete w.dicht;
      delete w.pogingen;
      w.gekeken = 0;
    }
    for (const info of Object.values(staat2.bronnen)) {
      for (const k of [info.kaart, info.extra]) if (k) {
        k.klaar = false;
        for (const [id, d] of Object.entries(k.gezien || {})) if (d >= dag - 1) delete k.gezien[id];
      }
      if (!info.afgekeurd) continue;
      info.eerder = Object.keys(info.afgekeurd).slice(-300);
      for (const [id, t] of Object.entries(info.afgekeurd)) if (t > 0) delete info.afgekeurd[id];
    }
  }
  staat2.keur = REGELS;
  const rijp = (bron, info) => !bron.open || info.sinds > 0 && now() - info.sinds > 24 * UUR;
  const vanHost = /* @__PURE__ */ new Map();
  function bruikbaar(ruw, bron) {
    const l = ruw.map((r) => normaliseer(r, bron)).filter(Boolean);
    if (l.length >= 4 && new Set(l.map((w) => w.huur)).size === 1 && !l.some((w) => w.m2 || w.kamers || STRAAT.test(w.titel) || /\d/.test(w.titel))) return [];
    const g = l.filter((w) => GRENZEN.has(w.huur));
    return g.length >= 3 && g.length >= l.length * 0.6 ? l.filter((w) => !GRENZEN.has(w.huur)) : l;
  }
  function slaOp(bron, info, ruw, teller, stil = false) {
    const lijst2 = bruikbaar(ruw, bron);
    const hier = new Set(lijst2.map((w) => w.id));
    const kenmerk = (w) => [w.titel, w.stad, w.kaartHuur || w.huur, w.m2 || ""].join("|").toLowerCase();
    for (const r of ruw) {
      if (!r || !r.url || !WEG_KAART.test((r.titel || "") + " " + (r.tekst || ""))) continue;
      let id = "";
      try {
        id = idVoor(r.url);
      } catch {
        continue;
      }
      const w = staat2.woningen[id];
      if (w && w.bron === bron.naam && !hier.has(id)) {
        delete staat2.woningen[id];
        (info.afgekeurd ||= {})[id] = -now();
        teller.verhuurd = (teller.verhuurd || 0) + 1;
      }
    }
    let weg = null;
    const eerder = (w) => {
      if (!weg) {
        weg = /* @__PURE__ */ new Map();
        for (const o of Object.values(staat2.woningen)) if (o.bron === bron.naam && !hier.has(o.id)) {
          const k = kenmerk(o);
          weg.has(k) ? weg.get(k).push(o) : weg.set(k, [o]);
        }
      }
      const l = weg.get(kenmerk(w));
      return l && l.shift();
    };
    for (const w of lijst2) {
      teller.gevonden++;
      const nee = (info.afgekeurd || {})[w.id];
      if (nee > 0) {
        info.afgekeurd[w.id] = now();
        continue;
      }
      if (nee < 0) {
        if (now() + nee < 72 * UUR) continue;
        delete info.afgekeurd[w.id];
      }
      let bestaand = staat2.woningen[w.id];
      const nu2 = new Date(now()).toISOString();
      if (!bestaand && (bestaand = eerder(w))) delete staat2.woningen[bestaand.id];
      if (bestaand) {
        const extra = { m2: w.m2 ?? bestaand.m2 ?? null, kamers: w.kamers ?? bestaand.kamers ?? null, type: w.type === "Woning" ? bestaand.type || w.type : w.type, stad: w.stad || bestaand.stad || "" };
        extra.viaKaart = void 0;
        if (bestaand.kaartHuur && bestaand.kaartHuur === w.huur) extra.huur = bestaand.huur;
        else extra.kaartHuur = void 0;
        staat2.woningen[w.id] = { ...bestaand, ...w, ...extra, eerstGezien: bestaand.eerstGezien, laatstGezien: nu2 };
      } else {
        const was = bekendVoor.get(w.id);
        staat2.woningen[w.id] = { ...w, eerstGezien: nu2, laatstGezien: nu2, melden: info.basis === true && !stil && rijp(bron, info) && !(info.eerder || []).includes(w.id), wacht: true, ...was || {} };
        if (!was) {
          nieuw.push(staat2.woningen[w.id]);
          teller.nieuw++;
        }
      }
    }
  }
  const telBruikbaar = (ruw, bron) => bruikbaar(ruw, bron).length;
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
    if (res.reden === "robots-onbereikbaar" && /CERT|TLS|SSL|SIGNATURE|EPROTO|ECONNREFUSED/i.test(res.detail || "")) {
      const r = await fetcher2.get(bron.start.replace(/^https:/, "http:"));
      if (r.status === 200) res = r;
    }
    if (res.detail) info.detail = res.detail;
    else delete info.detail;
    if (res.status !== 200) {
      if (res.reden === "geweigerd") geweigerd(info, res);
      return res.reden || "fout";
    }
    const basis = res.url || bron.start;
    if (gokSite(res.html)) return "reclame";
    if (opPlatform(basis) || (res.html.match(/href=["'][^"']*\/oproepen\/\d+/gi) || []).length >= 3) return "platform";
    info.host = kernHost(new URL(basis).hostname);
    const ander = vanHost.get(info.host);
    if (ander && ander !== bron.naam && levert({ naam: ander }) === 0) return "dubbel";
    const zuinig = await fetcher2.pauzeVoor(new URL(basis).origin) > 1e4;
    let beste = { url: basis, uit: extract(res.html, basis, bron) };
    let besteAantal = telBruikbaar(beste.uit.ruw, bron);
    const merk = { p: 1, ...kijkmerk(res.html) };
    let vb = kijkVoorbeeld(res.html), vbUrl = basis;
    const gehad = /* @__PURE__ */ new Set([canonieleUrl(basis)]);
    const verder = [];
    let nee = null;
    let kans = "";
    async function probeer(link) {
      const sleutel2 = canonieleUrl(link);
      if (nee || gehad.has(sleutel2) || verkeerd(link)) return;
      gehad.add(sleutel2);
      const r = await fetcher2.get(link);
      if (r.reden === "geweigerd") {
        nee = r;
        return;
      }
      if (r.status !== 200) return;
      const waar = r.url || link;
      if (verkeerd(waar) || waar !== link && gehad.has(canonieleUrl(waar))) return;
      gehad.add(canonieleUrl(waar));
      const uit2 = extract(r.html, waar, bron);
      const n = telBruikbaar(uit2.ruw, bron);
      if (!n && !kans && HUURT.test(new URL(waar).pathname) && !NIET2.test(new URL(waar).pathname)) kans = waar;
      if (n > besteAantal) {
        beste = { url: waar, uit: uit2 };
        besteAantal = n;
      }
      const km = kijkmerk(r.html);
      if (!n && (!vb.v || HUURT.test(new URL(waar).pathname))) {
        const x = kijkVoorbeeld(r.html);
        if (x.v) {
          vb = x;
          vbUrl = waar;
        } else if (!vb.b) vb.b = x.b;
      }
      merk.p++;
      merk.h = Math.max(merk.h, km.h);
      merk.k = Math.max(merk.k, km.k);
      merk.js ||= km.js;
      if (!n) verder.push(...aanbodLinks(r.html, waar).filter((l) => HUURT.test(new URL(l).pathname + new URL(l).search)));
    }
    const eerste2 = aanbodLinks(res.html, basis, zuinig ? 2 : 5);
    for (const link of eerste2) await probeer(link);
    if (besteAantal < 1 && !zuinig) for (const link of [...new Set(verder)].filter((l) => !gehad.has(l)).slice(0, 3)) await probeer(link);
    if (besteAantal < 1 && !zuinig && !eerste2.some((l) => HREF_STERK.test(new URL(l).pathname))) for (const pad of VASTE_PADEN) {
      if (besteAantal < 1) await probeer(new URL(pad, basis).href);
    }
    if (nee && besteAantal < 1) {
      geweigerd(info, nee);
      return "geweigerd";
    }
    if (besteAantal < 1 && !zuinig) for (const link of eigenHuursite(res.html, basis)) {
      const ander2 = vanHost.get(kernHost(new URL(link).hostname));
      if (ander2 && ander2 !== bron.naam) return "dubbel";
      await probeer(link);
      if (besteAantal < 1) {
        for (const l of aanbodLinks((await fetcher2.get(link)).html || "", link, 3)) if (besteAantal < 1) await probeer(l);
      }
      if (besteAantal >= 1) {
        info.host = kernHost(new URL(beste.url).hostname);
        break;
      }
    }
    nee = null;
    if (besteAantal < 1 && !zuinig) {
      const kaart = await zoekKaart(basis);
      merk.s = kaart.huur.length;
      merk.o = kaart.open.length;
      if (kaart.huur.length || kaart.open.length && !(merk.k > 5 && !merk.h)) {
        await leesKaart(bron, info, teller, kaart);
        if (teller.gevonden > 0) {
          info.kaart.delen = kaart.delen;
          info.kaart.basis = basis;
          delete info.merk;
          vanHost.set(info.host, bron.naam);
          teller.methode = "sitemap";
          return "ok";
        }
      }
    }
    if (besteAantal < 1) {
      delete info.kaart;
      if (kans) info.kans = { url: kans, gezien: now() };
      else delete info.kans;
      info.merk = { ...merk, ...vb.b ? { b: vb.b } : {}, ...vb.v ? { v: vb.v, u: vbUrl.slice(0, 110) } : {} };
      await meldNul(bron, basis, res.html, { methode: "ontdekken", kaarten: 0, geprobeerd: eerste2 });
      return "geen-aanbod-gevonden";
    }
    delete info.merk;
    delete info.kaart;
    delete info.kans;
    info.gevondenUrl = beste.url;
    vanHost.set(info.host, bron.naam);
    info.nulRondes = 0;
    teller.methode = beste.uit.methode;
    slaOp(bron, info, beste.uit.ruw, teller);
    return "ok";
  }
  async function zoekKaart(basis) {
    const origin = new URL(basis).origin;
    const genoemd = await fetcher2.sitemaps(origin);
    const lijst2 = genoemd.length ? genoemd.filter((u) => {
      try {
        return zelfdeSite(new URL(u).host, new URL(basis).host);
      } catch {
        return false;
      }
    }) : [origin + "/sitemap.xml", origin + "/sitemap_index.xml", origin + "/wp-sitemap.xml"];
    const delen2 = /* @__PURE__ */ new Map();
    for (const adres2 of lijst2.slice(0, 3)) {
      const r = await fetcher2.get(adres2, { xml: true });
      if (r.status !== 200) continue;
      const s = leesSitemap(r.html);
      if (s.paginas.length) delen2.set(adres2, s.paginas);
      for (const d of kiesDeel(s.index)) if (!delen2.has(d)) delen2.set(d, null);
      if (delen2.size) break;
    }
    return leesDelen([...delen2.entries()].slice(0, 3), basis);
  }
  async function leesDelen(delen2, basis) {
    const uit2 = { delen: [], huur: [], open: [], gelezen: 0 };
    for (const [adres2, klaar] of delen2) {
      let paginas = klaar;
      if (!paginas) {
        const r = await fetcher2.get(adres2, { xml: true });
        if (r.status !== 200) continue;
        paginas = leesSitemap(r.html).paginas;
      }
      const l = woningLinks(paginas, basis, adres2.split("/").pop());
      uit2.gelezen++;
      if (l.huur.length || l.open.length) {
        uit2.delen.push(adres2);
        uit2.huur.push(...l.huur);
        uit2.open.push(...l.open);
      }
    }
    return uit2;
  }
  async function leesKaart(bron, info, teller, kaart, aanvullen2 = false) {
    const k = aanvullen2 ? info.extra ||= {} : info.kaart ||= {};
    k.gezien ||= {};
    const dag = Math.floor(now() / (24 * UUR));
    const alle = kaart.huur.length ? kaart.huur : kaart.open;
    const online = new Set(alle.map((u) => idVoor(u)));
    const nieuws = k.klaar === true && rijp(bron, info);
    const tijdOp = () => now() - start > budgetMs;
    const lees = async (url) => {
      const r = await fetcher2.get(url);
      if (r.reden === "geweigerd") {
        geweigerd(info, r);
        return "stop";
      }
      if (r.status !== 200) return r.status === 404 || r.status === 410 ? null : "fout";
      if (teOud(bron, r.html)) return null;
      const x = leesWoning(r.html, url);
      const w = x.ruw ? normaliseer(x.ruw, bron) : null;
      return w && !verdachtePrijs(w) && huurBewijs(r.html, w) === "ja" ? { ...w, keur: KEUR, bewijs: "ja", gekeken: now() } : null;
    };
    const kort = (id) => id.slice(0, 8);
    const vanBron = Object.values(staat2.woningen).filter((w) => w.bron === bron.naam);
    const bekend = new Set(vanBron.map((w) => padSleutel(w.url)));
    const adressen = new Set(vanBron.map(dubbelSleutel).filter(Boolean));
    let gelezen = 0, rest = false;
    for (const url of alle.slice(0, 350)) {
      const id = idVoor(url);
      if (staat2.woningen[id] || k.gezien[kort(id)] || bekend.has(padSleutel(url))) continue;
      if (gelezen >= (kaart.huur.length ? 20 : 12) || tijdOp()) {
        rest = true;
        break;
      }
      gelezen++;
      const w = await lees(url);
      if (w === "stop") return;
      if (w === "fout") {
        const mis = k.mis ||= {};
        if (mis[kort(id)]) {
          delete mis[kort(id)];
          k.gezien[kort(id)] = dag;
        } else {
          mis[kort(id)] = 1;
          rest = true;
        }
        continue;
      }
      const sleutel2 = w ? dubbelSleutel(w) : "";
      if (!w || sleutel2 && adressen.has(sleutel2)) {
        k.gezien[kort(id)] = dag;
        continue;
      }
      if (sleutel2) adressen.add(sleutel2);
      const nu2 = new Date(now()).toISOString();
      const was = bekendVoor.get(w.id);
      staat2.woningen[w.id] = { ...w, eerstGezien: nu2, laatstGezien: nu2, nagekeken: true, melden: nieuws, ...aanvullen2 ? { viaKaart: true } : {}, ...was || {} };
      if (!was) {
        nieuw.push(staat2.woningen[w.id]);
        teller.nieuw++;
      }
    }
    if (!rest) k.klaar = true;
    const eigen = Object.values(staat2.woningen).filter((w) => w.bron === bron.naam && (!aanvullen2 || w.viaKaart)).sort((a, b2) => a.laatstGezien < b2.laatstGezien ? -1 : 1);
    let na2 = 0;
    for (const w of eigen) {
      if (online.size && !online.has(w.id)) {
        delete staat2.woningen[w.id];
        continue;
      }
      if (w.keur === KEUR && now() - new Date(w.laatstGezien).getTime() < 20 * UUR || na2 >= 60 || tijdOp()) continue;
      na2++;
      const v = await lees(w.url);
      if (v === "stop") return;
      if (v === "fout") continue;
      if (!v) {
        delete staat2.woningen[w.id];
        k.gezien[kort(w.id)] = dag;
        continue;
      }
      Object.assign(w, { huur: v.huur, m2: v.m2 ?? w.m2, kamers: v.kamers ?? w.kamers, stad: v.stad || w.stad, keur: KEUR, bewijs: "ja", gekeken: now(), laatstGezien: new Date(now()).toISOString() });
    }
    if (!aanvullen2) teller.gevonden += Object.values(staat2.woningen).filter((w) => w.bron === bron.naam).length;
    const g = Object.entries(k.gezien);
    if (g.length > 400) k.gezien = Object.fromEntries(g.sort((a, b2) => b2[1] - a[1]).slice(0, 400));
  }
  async function vulAan(bron, info, teller, url) {
    const origin = new URL(url).origin;
    if (await fetcher2.pauzeVoor(origin) > 1e4) {
      info.extraNa = now() + 7 * 24 * UUR;
      return;
    }
    const kaart = info.extra && info.extra.delen ? await leesDelen(info.extra.delen.map((d) => [d, null]), origin + "/") : await zoekKaart(origin + "/");
    if (!kaart.huur.length) {
      delete info.extra;
      info.extraNa = now() + 7 * 24 * UUR;
      return;
    }
    (info.extra ||= {}).delen = kaart.delen;
    await leesKaart(bron, info, teller, { ...kaart, open: [] }, true);
    info.extraNa = now() + (info.extra.klaar ? 3 : 1) * UUR - 15 * 6e4;
  }
  const teOud = (bron, html) => {
    if (!bron.open) return false;
    const t = paginaDatum(html);
    return t > 0 && now() - t > JAAR;
  };
  async function keurNa(bron, info, teller) {
    const open = bron.open === true, wanneer = (open ? 24 : 48) * UUR;
    const mist = (w) => {
      const t = Date.parse(w.laatstGezien);
      return info.vol > 0 && !w.viaKaart && !info.kaart && t < info.vol - 10 * 6e4 && now() - t < 48 * UUR && (w.gekeken || 0) < t + 10 * 6e4;
    };
    const rang = (w) => verdachtePrijs(w) ? 0 : w.wacht || !w.nagekeken ? 1 : mist(w) ? 1.5 : w.keur !== KEUR ? open ? 2 : 4 : !w.stad && !w.stadGezocht ? 3 : now() - (w.gekeken || 0) > wanneer ? 4 : 9;
    const lijst2 = Object.values(staat2.woningen).filter((w) => w.bron === bron.naam && !(w.dicht && now() - w.dicht < 72 * UUR) && rang(w) < 9).sort((a, b2) => rang(a) - rang(b2) || (a.type === "Woning" ? 0 : 1) - (b2.type === "Woning" ? 0 : 1) || (a.gekeken || 0) - (b2.gekeken || 0) || (a.eerstGezien < b2.eerstGezien ? 1 : -1)).slice(0, nakijken * 5).filter((w, i) => open || rang(w) < 4 || i < nakijken * 1.5);
    const bestaatNiet = [], verhuurd = [];
    const schrap = (w, later = false) => {
      (info.afgekeurd ||= {})[w.id] = later ? -now() : now();
      delete staat2.woningen[w.id];
      const i = nieuw.findIndex((x) => x.id === w.id);
      if (i >= 0) {
        nieuw.splice(i, 1);
        teller.nieuw--;
      }
      teller.afgekeurd = (teller.afgekeurd || 0) + 1;
    };
    let gelukt = 0;
    for (const w of lijst2) {
      if (now() - start > budgetMs) break;
      const r = await fetcher2.get(w.url);
      if (r.reden === "geweigerd") {
        geweigerd(info, r);
        break;
      }
      if (r.status === 200) gelukt++;
      if (r.status !== 200) {
        w.pogingen = (w.pogingen || 0) + 1;
        if ((r.status === 404 || r.status === 410) && w.pogingen >= 2) bestaatNiet.push(w);
        else if (w.pogingen >= 3) {
          delete w.pogingen;
          if (open && w.keur !== KEUR) w.dicht = now();
          else {
            w.nagekeken = true;
            w.gekeken = now();
            if (w.wacht) {
              delete w.wacht;
              w.melden = false;
              w.bewijs = "onbekend";
            }
          }
        }
        continue;
      }
      const p = leesPagina(r.html, w.titel, w.huur);
      if (teOud(bron, r.html)) p.soort = "zakelijk";
      else if (p.soort !== "zakelijk" && isWeg(r.html, w.url)) {
        verhuurd.push(w);
        continue;
      }
      if (verdachtePrijs(w)) {
        const x = leesWoning(r.html, w.url);
        const echt = x.ruw && !verdachtePrijs({ ...w, huur: x.ruw.huur }) ? x.ruw.huur : 0;
        if (echt) {
          w.kaartHuur = w.huur;
          w.huur = echt;
        } else p.soort = "zakelijk";
      }
      const bewijs = p.soort === "zakelijk" ? "nee" : huurBewijs(r.html, w);
      if (bewijs === "nee") {
        schrap(w);
        if (p.soort !== "zakelijk") teller.koop = (teller.koop || 0) + 1;
        continue;
      }
      if (open && bewijs !== "ja") {
        w.bewijs = bewijs;
        w.gekeken = now();
        w.dicht = now();
        teller.onbekend = (teller.onbekend || 0) + 1;
        continue;
      }
      w.bewijs = bewijs;
      if (!w.stad || !kenPlaats(w.stad, 2)) {
        w.stad = bepaalStad({ titel: w.titel, tekst: p.waar, url: w.url, pagina: true }) || "";
        w.stadGezocht = true;
      }
      if (!w.kamers && p.kamers) w.kamers = p.kamers;
      if (!w.m2 && p.m2) w.m2 = p.m2;
      if (w.type === "Woning" && p.type) w.type = grootte(p.type, w.m2);
      Object.assign(w, { nagekeken: true, keur: KEUR, gekeken: now() });
      delete w.pogingen;
      delete w.dicht;
      if (w.wacht) {
        if (bewijs !== "ja") w.melden = false;
        else if (w.melden && Date.parse(w.eerstGezien) < start) w.eerstGezien = new Date(now()).toISOString();
        delete w.wacht;
      }
      teller.nagekeken = (teller.nagekeken || 0) + 1;
    }
    for (const w of bestaatNiet) {
      if (gelukt || bestaatNiet.length < 3) schrap(w);
      else if (open) w.dicht = now();
      else {
        w.nagekeken = true;
        w.gekeken = now();
      }
    }
    const overal = !open && verhuurd.length >= 5 && verhuurd.length >= gelukt * 0.9;
    for (const w of verhuurd) {
      if (overal) Object.assign(w, { nagekeken: true, keur: KEUR, gekeken: now() });
      else {
        schrap(w, true);
        teller.verhuurd = (teller.verhuurd || 0) + 1;
      }
    }
    for (const [id, t] of Object.entries(info.afgekeurd || {})) if (now() - Math.abs(t) > 30 * 24 * UUR) delete info.afgekeurd[id];
  }
  async function doeBron(bron) {
    const info = staat2.bronnen[bron.naam] ||= { paginas: {} };
    info.paginas ||= {};
    if (info.pauzeTot && info.pauzeTot > now()) return verslag.push({ bron: bron.naam, status: "gepauzeerd", tot: new Date(info.pauzeTot).toISOString() });
    if (minBronIntervalMs && info.laatst && now() - info.laatst < minBronIntervalMs) return;
    const teller = { gevonden: 0, nieuw: 0, methode: "" };
    let status = "ok";
    let urls = Array.isArray(bron.urls) && bron.urls.length ? bron.urls : null;
    if (!urls && info.gevondenUrl && (info.nulRondes || 0) < 12) urls = [info.gevondenUrl];
    if (!urls && info.kaart && info.kaart.delen && info.kaart.basis) {
      const kaart = await leesDelen(info.kaart.delen.map((d) => [d, null]), info.kaart.basis);
      teller.methode = "sitemap";
      if (kaart.gelezen) {
        await leesKaart(bron, info, teller, kaart);
        status = "ok";
        info.nulRondes = teller.gevonden ? 0 : (info.nulRondes || 0) + 1;
      } else {
        status = "http";
        info.nulRondes = (info.nulRondes || 0) + 1;
      }
      if (info.nulRondes >= 12) {
        delete info.kaart;
        delete info.nulRondes;
      }
    } else if (!urls) {
      const wacht = info.ontdekNa && info.ontdekNa > now();
      if (wacht && !(info.kans && now() - info.kans.gezien > KANS_UUR * UUR)) return verslag.push({ bron: bron.naam, status: info.status || "geen-aanbod-gevonden", gevonden: 0, nieuw: 0 });
      delete info.gevondenUrl;
      if (wacht) {
        const res = await fetcher2.get(info.kans.url);
        info.kans.gezien = now();
        if (res.reden === "geweigerd") geweigerd(info, res);
        const uit2 = res.status === 200 ? extract(res.html, res.url || info.kans.url, bron) : { ruw: [] };
        const n = telBruikbaar(uit2.ruw, bron);
        if (!n) return verslag.push({ bron: bron.naam, status: "geen-aanbod-gevonden", gevonden: 0, nieuw: 0 });
        info.gevondenUrl = res.url || info.kans.url;
        info.nulRondes = 0;
        if (n <= 4) {
          info.basis = true;
          info.sinds = 1;
        }
        delete info.kans;
        delete info.merk;
        teller.methode = uit2.methode;
        slaOp(bron, info, uit2.ruw, teller);
      } else status = await ontdek(bron, info, teller);
    } else {
      const begin = now();
      let heel = true;
      for (const url of urls) {
        if (now() - start > budgetMs) {
          heel = false;
          break;
        }
        const pagina = info.paginas[url] ||= {};
        const res = await fetcher2.get(url, urls.length > 1 || info.diepNa && info.diepNa <= now() ? {} : { etag: pagina.etag, lastModified: pagina.lastModified });
        if (res.status === 304) {
          status = "ongewijzigd";
          const van = Object.values(staat2.woningen).filter((w) => w.bron === bron.naam);
          const grens2 = (info.gelezen || Math.max(0, ...van.map((w) => Date.parse(w.laatstGezien) || 0))) - 10 * 6e4;
          for (const w of van) if (Date.parse(w.laatstGezien) >= grens2) w.laatstGezien = new Date(now()).toISOString();
          if (info.diepNa) heel = false;
          continue;
        }
        if (res.status !== 200) {
          heel = false;
          status = res.reden || "fout";
          if (res.reden === "geweigerd") geweigerd(info, res);
          break;
        }
        pagina.etag = res.etag || null;
        pagina.lastModified = res.lastModified || null;
        const { methode, ruw } = extract(res.html, res.url || url, bron);
        teller.methode = methode;
        const voor2 = teller.gevonden;
        if (url === urls[0]) info.gelezen = begin;
        slaOp(bron, info, ruw, teller);
        if (teller.gevonden === voor2) heel = false;
        if (status === "ok" && !ruw.length) status = "niets-herkend";
        const meer = diep > 1 && teller.gevonden - voor2 >= 5 ? vervolgPaginas(res.html, res.url || url, diep) : [];
        if (meer.length && (info.diepNa || 0) > now()) heel = false;
        else if (meer.length) {
          let vol = true;
          for (const p of meer) {
            if (now() - start > budgetMs) {
              vol = false;
              break;
            }
            const r = await fetcher2.get(p);
            if (r.reden === "geweigerd") {
              geweigerd(info, r);
              vol = false;
              break;
            }
            if (r.status !== 200) break;
            const hier = teller.gevonden, eerder = Object.keys(staat2.woningen).length;
            const x = extract(r.html, r.url || p, bron);
            slaOp(bron, info, x.ruw, teller, true);
            teller.paginas = (teller.paginas || 1) + 1;
            if (teller.gevonden === hier) break;
            if (Object.keys(staat2.woningen).length === eerder && teller.paginas > 3 && !info.diepNa) break;
          }
          if (vol) info.diepNa = now() + 6 * UUR;
          else heel = false;
        }
        if (teller.gevonden === voor2) await meldNul(bron, url, res.html, { methode, kaarten: ruw.length, voorbeeld: ruw.slice(0, 5) });
      }
      if (heel) info.vol = begin;
      if (status === "ok" || status === "niets-herkend") info.nulRondes = teller.gevonden ? 0 : (info.nulRondes || 0) + 1;
    }
    if (nakijken && (status === "ok" || status === "ongewijzigd")) await keurNa(bron, info, teller);
    const overzicht = Array.isArray(bron.urls) && bron.urls[0] || info.gevondenUrl;
    if (aanvullen && overzicht && !bron.open && raakt(status) && Math.max(teller.gevonden, info.gevonden || 0) >= 8 && (info.extraNa || 0) <= now() && now() - start < budgetMs) await vulAan(bron, info, teller, overzicht);
    const raak = raakt(status);
    if (raak) {
      delete info.missers;
      delete info.ontdekNa;
      delete info.detail;
    } else if (!info.gevondenUrl && !info.kaart && !(Array.isArray(bron.urls) && bron.urls.length)) {
      info.missers = (info.missers || 0) + 1;
      const stap = /ENOTFOUND|EAI_AGAIN/.test(info.detail || "") ? [72, 336, 720, 720] : /^(reclame|dubbel|platform)$/.test(status) ? [336, 720, 720, 720] : bron.open ? [96, 168, 168, 168] : [6, 24, 72, 168];
      info.ontdekNa = now() + stap[Math.min(info.missers, 4) - 1] * UUR;
    }
    if ((status === "ok" || status === "ongewijzigd") && (teller.gevonden > 0 || info.basis)) {
      info.basis = true;
      info.sinds ||= now();
    }
    info.laatst = now();
    info.status = status;
    if (status !== "ongewijzigd") info.gevonden = teller.gevonden;
    if (teller.methode) info.methode = teller.methode;
    verslag.push({ bron: bron.naam, status, detail: raak ? "" : info.detail || "", methode: teller.methode, gevonden: teller.gevonden, nieuw: teller.nieuw, nagekeken: teller.nagekeken || 0, afgekeurd: teller.afgekeurd || 0, verhuurd: teller.verhuurd || 0, koop: teller.koop || 0, onbekend: teller.onbekend || 0 });
  }
  for (const b2 of bronnen2) if (Array.isArray(b2.urls) && b2.urls.length) {
    const i = staat2.bronnen[b2.naam] ||= { paginas: {} };
    try {
      i.host = kernHost(new URL(b2.urls[0]).hostname);
    } catch {
    }
  }
  for (const i of Object.values(staat2.bronnen)) if (!i.host && i.gevondenUrl) {
    try {
      i.host = kernHost(new URL(i.gevondenUrl).hostname);
    } catch {
    }
  }
  for (const [naam, i] of Object.entries(staat2.bronnen)) if (i.host && actief.has(naam) && (i.gevondenUrl || i.kaart || i.basis) && !vanHost.has(i.host)) vanHost.set(i.host, naam);
  const levert = (b2) => {
    const i = staat2.bronnen[b2.naam] || {};
    return i.basis || i.gevondenUrl || i.kaart || Array.isArray(b2.urls) && b2.urls.length ? 0 : 1;
  };
  const rij = bronnen2.filter((b2) => b2.actief && b2.naam && (Array.isArray(b2.urls) && b2.urls.length || b2.start)).filter((b2) => fase2 === "alles" || fase2 === "leveren" === (levert(b2) === 0));
  const had = (b2) => na[b2.naam] ? 0 : 1;
  rij.sort((a, b2) => levert(a) - levert(b2) || had(a) - had(b2) || ((staat2.bronnen[a.naam] || {}).laatst || 0) - ((staat2.bronnen[b2.naam] || {}).laatst || 0));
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
  const eerste = /* @__PURE__ */ new Set();
  for (const w of Object.values(staat2.woningen).sort((a, b2) => a.eerstGezien < b2.eerstGezien ? -1 : 1)) {
    const k = dubbelSleutel(w);
    if (k && eerste.has(k)) w.melden = false;
    else if (k) eerste.add(k);
  }
  staat2.bijgewerkt = new Date(now()).toISOString();
  await opslag2.bewaar(staat2);
  return { nieuw, verslag, geschrapt, totaal: Object.keys(staat2.woningen).length, duurMs: now() - start };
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
var gestart = Date.now();
var site = env.SITE_URL || "";
var fase = ["leveren", "verkennen", "adressen"].includes(env.FASE) ? env.FASE : "alles";
var userAgent = `WoningaBot/0.4 (huurwoning-alerts; +${site}#bot)`;
var opslag = bestandOpslag("data/staat.json");
mkdirSync("data", { recursive: true });
var DAG = 24 * 3600 * 1e3;
var leesLijst = (pad) => {
  try {
    return { opgehaald: 0, lijst: [], ...JSON.parse(readFileSync(pad, "utf8")) };
  } catch {
    return { opgehaald: 0, lijst: [] };
  }
};
var overture = leesLijst("data/overture.json");
if (fase === "adressen") {
  try {
    execFileSync("npm", ["install", "--no-save", "--no-audit", "--no-fund", "@duckdb/node-api@2.0.1-r.2"], { stdio: "ignore", timeout: 18e4 });
  } catch (e) {
    console.log("duckdb: " + String(e.message).slice(0, 200));
  }
  const lijst2 = await haalOverture();
  const goed = lijst2.length >= Math.max(200, overture.lijst.length * 0.6);
  writeFileSync("data/overture.json", JSON.stringify({ opgehaald: goed ? Date.now() : overture.opgehaald, poging: Date.now(), bron: "Overture Maps Foundation, overturemaps.org", licentie: "https://cdla.dev/permissive-2-0/", uitgave: lijst2.uitgave || "", soorten: lijst2.soorten || {}, lijst: goed ? lijst2 : overture.lijst }));
  process.exit(0);
}
if (fase === "verkennen" && env.OSM !== "uit" && Date.now() - overture.opgehaald > 30 * DAG && Date.now() - (overture.poging || 0) > DAG) {
  try {
    execFileSync(process.execPath, [process.argv[1]], { env: { ...env, FASE: "adressen" }, stdio: "inherit", timeout: 9 * 6e4 });
  } catch (e) {
    console.log("Overture overgeslagen: " + String(e.message).slice(0, 200));
  }
  overture = leesLijst("data/overture.json");
}
var makelaars = leesLijst("data/makelaars.json");
if (fase !== "leveren" && env.OSM !== "uit" && (Date.now() - (makelaars.opgehaald || 0) > 7 * DAG || !makelaars.lijst.some((m) => m.titel))) {
  const lijst2 = await haalMakelaars({ userAgent });
  if (lijst2.length >= Math.max(50, makelaars.lijst.length * 0.6)) {
    makelaars = { opgehaald: Date.now(), bron: "OpenStreetMap (ODbL)", lijst: lijst2 };
    writeFileSync("data/makelaars.json", JSON.stringify(makelaars));
  }
}
var bronnen = voegSamen(voegSamen(bronnen_default, makelaars.lijst.filter(bruikbareSite)), overture.lijst.filter(bruikbareSite));
var beurt = 0;
if (fase === "verkennen") {
  const stand2 = await opslag.laad() || {};
  const b2 = stand2.bronnen || {}, nu2 = Date.now();
  beurt = bronnen.filter((x) => {
    const i = b2[x.naam] || {};
    return !i.basis && !i.gevondenUrl && !i.kaart && !(x.urls && x.urls.length) && (!(i.ontdekNa > nu2) || i.kans && nu2 - i.kans.gezien > KANS_UUR * 36e5) && !(i.pauzeTot > nu2);
  }).length;
  if (stand2.versie >= 4 && beurt < 60 && (/* @__PURE__ */ new Date()).getUTCHours() % 6) {
    console.log(`[verkennen] ${beurt} sites aan de beurt, overgeslagen tot de volgende grote ronde`);
    process.exit(0);
  }
  console.log(`[verkennen] ${beurt} sites aan de beurt`);
}
var fetcher = createFetcher({ userAgent, oudeNamen: ["VooraanBot"], minWachttijdMs: instellingen.minWachttijdMs ?? 2500, timeoutMs: 15e3 });
var uit = await runScrape({ bronnen, opslag, fetcher, fase, budgetMs: Number(env.BUDGET_MS || 42e4) - (Date.now() - gestart), bewaarDagen: instellingen.bewaarDagen ?? 14, maxWoningen: instellingen.maxWoningen ?? 2e4, gelijktijdig: Number(env.GELIJKTIJDIG || (beurt > 600 ? 90 : fase === "leveren" ? 60 : 0) || instellingen.gelijktijdig || 12) });
var staat = await opslag.laad();
var nu = Date.now();
var vertrouwd = new Set(bronnen_default.filter((b2, i) => i < 226 || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(b2.naam)).map((b2) => b2.naam));
var lijktWoning = (w) => kenPlaats(w.stad, 2) && [STRAAT.test(w.titel), /\d/.test(w.titel), w.m2, w.kamers, w.type && w.type !== "Woning"].filter(Boolean).length >= 2;
var VAAG = /\b(appartement|apartment|woning|woonhuis|huis|studio|kamer|room|gemeubileerde?|furnished|available|beschikbaar|binnenstad|prachtige?|mooie?|ruime?|luxe|vrijstaande?|verhuur|herenhuis|bedroom|bekijken?|details?|property|perporty|per month|view)\b|^(in|te)\s/i;
var NAGEKEKEN = /* @__PURE__ */ new Set(["vestim.nl", "nu-huren.nl", "housing4you.eu"]);
var openBron = new Set(bronnen.filter((b2) => b2.open).map((b2) => b2.naam));
var perSite = {};
for (const w of Object.values(staat.woningen)) if (openBron.has(w.bron)) (perSite[w.bron] ||= []).push(w.stad);
var wachtkamer = new Set(Object.entries(perSite).filter(([n, l]) => l.length >= 30 && new Set(l).size >= 15 && !NAGEKEKEN.has(n)).map(([n]) => n));
if (wachtkamer.size) console.log("eerst nakijken (lijkt een platform): " + [...wachtkamer].join(", "));
var kaal = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\d]/gu, "");
var toonTitel = (w) => kaal(w.titel) === kaal(w.stad) || !vertrouwd.has(w.bron) && !STRAAT.test(w.titel) && !/\d/.test(w.titel) && VAAG.test(w.titel) ? `${!w.type || w.type === "Woning" ? "Woonruimte" : w.type} in ${w.stad}` : w.titel;
var compleet = (w) => vertrouwd.has(w.bron) && !(staat.bronnen[w.bron] || {}).kaart || lijktWoning(w);
var vers = (w) => {
  const t = new Date(w.laatstGezien).getTime(), i = staat.bronnen[w.bron] || {};
  return nu - t < (w.viaKaart || i.kaart ? 48 : 24) * 3600 * 1e3 || nu - t < 48 * 3600 * 1e3 && !((i.gelezen || 0) > t + 2 * 3600 * 1e3);
};
var netteNaam = (b2) => (b2.titel || b2.naam).replace(/\s+\(?(?:mid-rent and free sector|mid-rent|free sector|student rooms|exchange rooms.*|student stay)\)?$/i, "").replace(/\s+(?:vrije sector|Mariënburg Campus)$/i, "").replace(/^Wonen bij Bouwinvest$/, "Bouwinvest");
var toon = new Map(bronnen.map((b2) => [b2.naam, netteNaam(b2)]));
var adres = (u) => {
  try {
    return kernHost(new URL(u).hostname);
  } catch {
    return "";
  }
};
var beginHost = new Map(bronnen.map((b2) => [b2.naam, adres(b2.start || (b2.urls || [])[0] || "")]));
var opHost = new Map(bronnen.map((b2) => [adres(b2.start || (b2.urls || [])[0] || ""), netteNaam(b2)]));
var naamVoor = (w) => {
  const a = adres(w.url), b2 = beginHost.get(w.bron) || "";
  return openBron.has(w.bron) && a && b2 && !zelfdeSite(a, b2) && !zelfdeBedrijf(a, b2) ? opHost.get(a) || a : toon.get(w.bron) || w.bron;
};
var dubbel = /* @__PURE__ */ new Set();
var woningen = Object.values(staat.woningen).filter((w) => vers(w) && compleet(w) && !w.wacht && w.bewijs !== "nee" && (w.keur === KEUR || !openBron.has(w.bron)) && !w.dicht && !wachtkamer.has(w.bron) && !verdachtePrijs(w)).sort((a, b2) => a.eerstGezien < b2.eerstGezien ? -1 : 1).filter((w) => {
  const k = dubbelSleutel(w);
  if (!k) return true;
  if (dubbel.has(k)) return false;
  dubbel.add(k);
  return true;
}).map((w) => ({ id: w.id, titel: toonTitel(w), stad: w.stad || "", type: w.type || "", huur: w.huur, m2: w.m2 || null, kamers: w.kamers || null, bron: naamVoor(w), url: w.url, eerstGezien: w.eerstGezien, melden: w.melden !== false && w.bewijs === "ja" })).reverse();
var perBron = {};
for (const w of woningen) perBron[w.bron] = (perBron[w.bron] || 0) + 1;
var stand = (b2) => (staat.bronnen[b2.naam] || {}).status || "";
var lijst = Object.entries(perBron).map(([naam, aantal]) => ({ naam, aantal }));
var leesbaar = bronnen.filter((b2) => ["ok", "ongewijzigd", "geen-aanbod-gevonden", "niets-herkend"].includes(stand(b2))).length;
writeFileSync("data/woningen.json", JSON.stringify({ bijgewerkt: new Date(nu).toISOString(), gescand: leesbaar, lijst: bronnen.length, leveren: lijst.length, bronnen: lijst, woningen }));
var som = (k) => uit.verslag.reduce((n, v) => n + (v[k] || 0), 0);
console.log(`[${fase}] ${uit.nieuw.length} nieuw, ${woningen.length} woningen online, ${lijst.length} van ${bronnen.length} sites leveren, ${leesbaar} leesbaar, ${uit.geschrapt} geschrapt, ${som("nagekeken")} nagekeken, ${som("afgekeurd")} afgekeurd (${som("verhuurd")} verhuurd, ${som("koop")} koop, ${som("onbekend")} zonder bewijs), ${Math.round(uit.duurMs / 1e3)} s`);
var tel = {};
for (const v of uit.verslag) {
  const k = v.status + (v.detail ? " " + v.detail : "");
  tel[k] = (tel[k] || 0) + 1;
}
console.log(Object.entries(tel).sort((a, b2) => b2[1] - a[1]).map(([k, n]) => `${n}x ${k}`).join(", "));
var wijze = {};
for (const v of uit.verslag) if (v.status === "ok" && v.gevonden) wijze[v.methode] = (wijze[v.methode] || 0) + 1;
console.log("manier: " + JSON.stringify(wijze));
for (const v of uit.verslag) if (v.fout) console.log(`  ${v.bron}: ${v.fout}`);
process.exit(0);
