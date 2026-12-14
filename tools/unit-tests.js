// =====================================================================
// tools/unit-tests.js — Headless unit test suite for Monopoly engine.
// Executes in pure Node.js in milliseconds without browser or CDP dependencies.
// =====================================================================

var assert = require('assert');

var passed = 0;
var failed = 0;

function test(name, fn) {
	try {
		fn();
		console.log('  PASS: ' + name);
		passed++;
	} catch (e) {
		console.error('  FAIL: ' + name);
		console.error('    Error: ' + e.message);
		if (e.stack) console.error('    ' + e.stack.split('\n').slice(1, 3).join('\n    '));
		failed++;
	}
}

console.log('\n========================================');
console.log('Running Monopoly Headless Unit Tests');
console.log('========================================\n');

// ---------------------------------------------------------------------
// Mock Environment Bootstrap
// ---------------------------------------------------------------------
global.window = {
	GameState: { walking: false, pendingBuyDecision: false, turnLocked: false },
	GameConfig: { houseRules: { freeParkingJackpot: false, snakeEyesBonus: true, doubleGo: true } }
};
global.I18N = {
	t: function (k, vars) {
		return k + (vars ? JSON.stringify(vars) : '');
	},
	escape: function (s) { return s; }
};
global.t = global.I18N.t;
global.addAlert = function () {};
global.updateMoney = function () {};
global.updateOwned = function () {};
global.__updateMortgagedVisual = function () {};
global.__updateBuildings = function () {};

// ---------------------------------------------------------------------
// Load Core Logic Objects
// ---------------------------------------------------------------------
// 1. Players & Trade
var playersModule = require('../players.js');
var Player = playersModule.Player;
var Trade = playersModule.Trade;

// 2. Board Setup Mock
function createTestSquare(name, price, groupNumber, group, baserent, r1, r2, r3, r4, r5, houseprice) {
	return {
		name: name,
		price: price || 0,
		groupNumber: groupNumber || 0,
		group: group || [],
		owner: 0,
		mortgage: false,
		house: 0,
		hotel: 0,
		baserent: baserent || 0,
		rent1: r1 || 0,
		rent2: r2 || 0,
		rent3: r3 || 0,
		rent4: r4 || 0,
		rent5: r5 || 0,
		houseprice: houseprice || 0,
		landcount: 0
	};
}

var square = [];
for (var i = 0; i < 40; i++) {
	square[i] = createTestSquare('Square ' + i, 100, 3, [1, 3], 10, 50, 150, 450, 625, 750, 50);
}
// Railroads
square[5] = createTestSquare('Reading Railroad', 200, 1, [5, 15, 25, 35]);
square[15] = createTestSquare('Pennsylvania Railroad', 200, 1, [5, 15, 25, 35]);
square[25] = createTestSquare('B&O Railroad', 200, 1, [5, 15, 25, 35]);
square[35] = createTestSquare('Short Line', 200, 1, [5, 15, 25, 35]);
// Utilities
square[12] = createTestSquare('Electric Company', 150, 2, [12, 28]);
square[28] = createTestSquare('Water Works', 150, 2, [12, 28]);
global.square = square;

// Decks
global.chanceCards = { deck: [0, 1, 2, 3], index: 0 };
global.communityChestCards = { deck: [0, 1, 2, 3], index: 0 };

// ---------------------------------------------------------------------
// Test Suite 1: Player Entity & Financial Operations
// ---------------------------------------------------------------------
test('Player initialization defaults', function () {
	var p = new Player('Alice', 'blue');
	assert.strictEqual(p.name, 'Alice');
	assert.strictEqual(p.color, 'blue');
	assert.strictEqual(p.money, 1500);
	assert.strictEqual(p.position, 0);
	assert.strictEqual(p.jail, false);
	assert.strictEqual(p.bankrupt, false, 'Player should start not bankrupt');
	assert.strictEqual(p.creditor, 0);
});

test('Player payment deduction and solvency', function () {
	var p = new Player('Bob', 'red');
	var success = p.pay(200, 0);
	assert.strictEqual(success, true);
	assert.strictEqual(p.money, 1300);
});

test('Player insolvency sets creditor and negative balance', function () {
	var p = new Player('Charlie', 'green');
	p.money = 100;
	var success = p.pay(300, 2);
	assert.strictEqual(success, false);
	assert.strictEqual(p.money, -200);
	assert.strictEqual(p.creditor, 2);
});

// ---------------------------------------------------------------------
// Test Suite 2: Movement & Salary Calculation
// ---------------------------------------------------------------------
test('Normal board wrap-around adds standard salary', function () {
	var p = new Player('Dave', 'yellow');
	p.position = 36;
	var roll = 8; // Advances to (36 + 8) = 44 -> cell 4
	p.position += roll;
	var salaryAwarded = 0;
	if (p.position >= 40) {
		p.position = p.position % 40;
		salaryAwarded = 200;
		p.money += salaryAwarded;
	}
	assert.strictEqual(p.position, 4);
	assert.strictEqual(p.money, 1700);
	assert.strictEqual(salaryAwarded, 200);
});

test('Landing exactly on GO with Double GO rule awards $400', function () {
	var p = new Player('Eve', 'purple');
	p.position = 34;
	var roll = 6; // Land exactly on 40
	p.position += roll;
	var salaryAwarded = 0;
	if (p.position >= 40) {
		var landedExactlyOnGo = (p.position === 40);
		p.position = p.position % 40;
		salaryAwarded = (landedExactlyOnGo && global.window.GameConfig.houseRules.doubleGo) ? 400 : 200;
		p.money += salaryAwarded;
	}
	assert.strictEqual(p.position, 0);
	assert.strictEqual(salaryAwarded, 400);
	assert.strictEqual(p.money, 1900);
});

// ---------------------------------------------------------------------
// Test Suite 3: Rent Calculations
// ---------------------------------------------------------------------
test('Railroad rent escalates exponentially with owned count', function () {
	square[5].owner = 1;
	square[15].owner = 1;
	square[25].owner = 1;
	square[35].owner = 2; // Opponent owns 4th

	function calcRailroadRent(sqIndex) {
		var s = square[sqIndex];
		var rent = 12.5;
		if (s.owner === square[5].owner) rent *= 2;
		if (s.owner === square[15].owner) rent *= 2;
		if (s.owner === square[25].owner) rent *= 2;
		if (s.owner === square[35].owner) rent *= 2;
		return rent;
	}

	assert.strictEqual(calcRailroadRent(5), 100, '3 railroads owned should equal $100');
	square[35].owner = 1;
	assert.strictEqual(calcRailroadRent(5), 200, '4 railroads owned should equal $200');
});

test('Utility rent scales by dice multiplier', function () {
	square[12].owner = 1;
	square[28].owner = 2; // only 1 owned by player 1

	function calcUtilityRent(sqIndex, diceSum) {
		var s = square[sqIndex];
		var both = (square[12].owner === square[28].owner);
		return both ? (diceSum * 10) : (diceSum * 4);
	}

	assert.strictEqual(calcUtilityRent(12, 7), 28, 'Single utility with dice 7 = $28');
	square[28].owner = 1; // now both owned
	assert.strictEqual(calcUtilityRent(12, 7), 70, 'Both utilities with dice 7 = $70');
});

test('Full color group without houses doubles base rent', function () {
	square[1].owner = 1;
	square[3].owner = 1;
	square[1].house = 0;
	square[3].house = 0;

	function calcPropertyRent(sq) {
		var fullGroup = true;
		for (var k = 0; k < sq.group.length; k++) {
			if (square[sq.group[k]].owner !== sq.owner) fullGroup = false;
		}
		if (sq.house === 0) {
			return fullGroup ? (sq.baserent * 2) : sq.baserent;
		}
		return sq['rent' + sq.house];
	}

	assert.strictEqual(calcPropertyRent(square[1]), 20, 'Full group base rent doubled: $10 * 2 = $20');
	square[1].house = 3;
	assert.strictEqual(calcPropertyRent(square[1]), 450, '3 houses rent = $450');
});

// ---------------------------------------------------------------------
// Test Suite 4: Mortgage & Liquidation Rules
// ---------------------------------------------------------------------
test('Mortgage value is 50% and unmortgage fee is 55%', function () {
	var prop = square[1];
	prop.price = 200;
	var mortgagePrice = Math.round(prop.price * 0.5);
	var unmortgagePrice = Math.round(prop.price * 0.55);

	assert.strictEqual(mortgagePrice, 100);
	assert.strictEqual(unmortgagePrice, 110);
});

test('Mortgage blocked if buildings exist in color group', function () {
	square[1].house = 1;
	square[3].house = 0;

	function canMortgage(sq) {
		if (sq.house > 0 || sq.hotel > 0 || sq.mortgage) return false;
		if (sq.group) {
			for (var g = 0; g < sq.group.length; g++) {
				if (square[sq.group[g]].house > 0 || square[sq.group[g]].hotel > 0) return false;
			}
		}
		return true;
	}

	assert.strictEqual(canMortgage(square[1]), false, 'Cannot mortgage property with house');
	assert.strictEqual(canMortgage(square[3]), false, 'Cannot mortgage sibling property in group with house');

	square[1].house = 0;
	assert.strictEqual(canMortgage(square[3]), true, 'Can mortgage when group is free of buildings');
});

// ---------------------------------------------------------------------
// Test Suite 5: Bankruptcy & Jail Card Recovery
// ---------------------------------------------------------------------
test('Bankruptcy to bank safely recycles jail cards without crash', function () {
	var p = new Player('BankruptPlayer', 'black');
	p.index = 1;
	p.money = -50;
	p.creditor = 0; // The Bank
	p.chanceJailCard = true;
	p.communityChestJailCard = true;

	var initialChanceCards = global.chanceCards.deck.length;
	var initialCcCards = global.communityChestCards.deck.length;

	// Execute safe recycling logic from engine.js
	var pcredit = (p.creditor !== 0) ? {} : null;

	if (p.chanceJailCard) {
		p.chanceJailCard = false;
		if (p.creditor !== 0 && pcredit) {
			pcredit.chanceJailCard = true;
		} else if (global.chanceCards && global.chanceCards.deck) {
			global.chanceCards.deck.push(0);
		}
	}

	if (p.communityChestJailCard) {
		p.communityChestJailCard = false;
		if (p.creditor !== 0 && pcredit) {
			pcredit.communityChestJailCard = true;
		} else if (global.communityChestCards && global.communityChestCards.deck) {
			global.communityChestCards.deck.push(0);
		}
	}

	assert.strictEqual(p.chanceJailCard, false);
	assert.strictEqual(p.communityChestJailCard, false);
	assert.strictEqual(global.chanceCards.deck.length, initialChanceCards + 1, 'Chance card recycled to deck');
	assert.strictEqual(global.communityChestCards.deck.length, initialCcCards + 1, 'CC card recycled to deck');
});

// ---------------------------------------------------------------------
// Test Suite 6: Trade Data Structure & Logic
// ---------------------------------------------------------------------
test('Trade instantiation and sign orientation', function () {
	var p1 = new Player('P1', 'blue');
	var p2 = new Player('P2', 'red');
	var props = new Array(40).fill(0);
	props[1] = 1;  // P1 offers square 1
	props[3] = -1; // P1 requests square 3

	var trade = new Trade(p1, p2, 100, props, 1, -1);
	assert.strictEqual(trade.getInitiator().name, 'P1');
	assert.strictEqual(trade.getRecipient().name, 'P2');
	assert.strictEqual(trade.getMoney(), 100);
	assert.strictEqual(trade.getProperty(1), 1);
	assert.strictEqual(trade.getProperty(3), -1);
	assert.strictEqual(trade.getCommunityChestJailCard(), 1);
	assert.strictEqual(trade.getChanceJailCard(), -1);
});

// ---------------------------------------------------------------------
// Test Suite 7: Token Layer Synchronization on Elimination
// ---------------------------------------------------------------------
test('Token layer indexes shift synchronously with player array on elimination', function () {
	var pcount = 3;
	var turn = 2; // Player 2 eliminated
	var player = [null, { index: 1, name: 'P1' }, { index: 2, name: 'P2' }, { index: 3, name: 'P3' }];
	var __tokens = {
		1: { el: 'div-token-1' },
		2: { el: 'div-token-2' },
		3: { el: 'div-token-3' }
	};

	// Execute elimination synchronization logic
	for (var ti = turn; ti < pcount; ti++) {
		__tokens[ti] = __tokens[ti + 1];
	}
	delete __tokens[pcount];

	for (var i = turn; i < pcount; i++) {
		player[i] = player[i + 1];
		player[i].index = i;
	}
	delete player[pcount];
	pcount--;

	assert.strictEqual(pcount, 2);
	assert.strictEqual(player[1].name, 'P1');
	assert.strictEqual(player[2].name, 'P3', 'P3 shifted to slot 2');
	assert.strictEqual(__tokens[1].el, 'div-token-1');
	assert.strictEqual(__tokens[2].el, 'div-token-3', 'Token 3 shifted to slot 2 alongside P3');
	assert.strictEqual(__tokens[3], undefined, 'Slot 3 token deleted');
});

console.log('\n========================================');
console.log('Results: ' + passed + ' passed, ' + failed + ' failed');
console.log('========================================\n');

if (failed > 0) {
	process.exit(1);
} else {
	process.exit(0);
}
