// Shared machinery between board editions. Loaded BEFORE any
// `<edition>.js`. The edition file fills in the board data
// (square[], chanceCards, communityChestCards, citytax, luxurytax,
// corrections, transtext) and may override utiltext if it differs.

function Square(name, pricetext, color, price, groupNumber, baserent, rent1, rent2, rent3, rent4, rent5) {
	this.name = name;
	this.pricetext = pricetext;
	this.color = color;
	this.owner = 0;
	this.mortgage = false;
	this.house = 0;
	this.hotel = 0;
	this.groupNumber = groupNumber || 0;
	this.price = (price || 0);
	this.baserent = (baserent || 0);
	this.rent1 = (rent1 || 0);
	this.rent2 = (rent2 || 0);
	this.rent3 = (rent3 || 0);
	this.rent4 = (rent4 || 0);
	this.rent5 = (rent5 || 0);
	this.landcount = 0;

	if (groupNumber === 3 || groupNumber === 4) {
		this.houseprice = 50;
	} else if (groupNumber === 5 || groupNumber === 6) {
		this.houseprice = 100;
	} else if (groupNumber === 7 || groupNumber === 8) {
		this.houseprice = 150;
	} else if (groupNumber === 9 || groupNumber === 10) {
		this.houseprice = 200;
	} else {
		this.houseprice = 0;
	}
}

function Card(text, action) {
	this.text = text;
	this.action = action;
}

// Default utility text is identical across both shipped editions; either
// edition may redefine `utiltext` after this file loads to override.
// Audit fix LOW#4: pulled the two sentences into i18n.js (deed.utilityRent*)
// so the deed card respects the active language instead of always rendering
// English. The HTML scaffolding (indent + line break) stays here so a future
// edition that wants its own copy can still drop in a plain-text override.
function utiltext() {
	var hasT = (typeof t === 'function');
	var line1 = hasT ? t('deed.utilityRentSingle')
	                 : 'If one "Utility" is owned rent is 4 times amount shown on dice.';
	var line2 = hasT ? t('deed.utilityRentBoth')
	                 : 'If both "Utilities" are owned rent is 10 times amount shown on dice.';
	return '&nbsp;&nbsp;&nbsp;&nbsp;' + line1 +
	       '<br /><br />&nbsp;&nbsp;&nbsp;&nbsp;' + line2;
}
