/* 
   Blackjack Trainer - JavaScript Port 
   Contains Game Engine + UI Logic
*/

// --- Enums & Constants ---
const Rank = {
    TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6, SEVEN: 7, EIGHT: 8, NINE: 9,
    TEN: 10, JACK: 11, QUEEN: 12, KING: 13, ACE: 14
};

const Suit = {
    HEARTS: 'Hearts', DIAMONDS: 'Diamonds', CLUBS: 'Clubs', SPADES: 'Spades'
};

// --- Game Engine Classes ---

class Card {
    constructor(rank, suit) {
        this.rank = rank;
        this.suit = suit;
    }

    get value() {
        if (this.rank === Rank.ACE) return 11;
        if (this.rank >= 10) return 10;
        return this.rank;
    }

    get hiLoValue() {
        if (this.rank >= 2 && this.rank <= 6) return 1;
        if (this.rank >= 7 && this.rank <= 9) return 0;
        return -1; // 10, J, Q, K, A
    }

    get rankName() {
        return Object.keys(Rank).find(key => Rank[key] === this.rank);
    }
}

class Deck {
    constructor(numDecks = 6) {
        this.numDecks = numDecks;
        this.cards = [];
        this.reset();
    }

    reset() {
        this.cards = [];
        for (let i = 0; i < this.numDecks; i++) {
            for (let suit of Object.values(Suit)) {
                for (let rank of Object.values(Rank)) {
                    this.cards.push(new Card(rank, suit));
                }
            }
        }
        this.shuffle();
    }

    shuffle() {
        for (let i = this.cards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
        }
    }

    deal() {
        if (this.cards.length === 0) this.reset();
        return this.cards.pop();
    }

    remainingDecks() {
        return Math.max(this.cards.length / 52, 0.5);
    }
}

class Hand {
    constructor() {
        this.cards = [];
        this.bet = 0;
    }

    addCard(card) {
        this.cards.push(card);
    }

    get value() {
        let val = this.cards.reduce((sum, c) => sum + c.value, 0);
        let aces = this.cards.filter(c => c.rank === Rank.ACE).length;

        while (val > 21 && aces > 0) {
            val -= 10;
            aces -= 1;
        }
        return val;
    }

    get isBlackjack() {
        return this.cards.length === 2 && this.value === 21;
    }

    get isSoft() {
        let val = this.cards.reduce((sum, c) => sum + c.value, 0);
        // If raw value > 21, we must reduce aces.
        // If after reducing all necessary aces, we still have one counted as 11, it's soft.
        let aces = this.cards.filter(c => c.rank === Rank.ACE).length;
        while (val > 21 && aces > 0) {
            val -= 10;
            aces -= 1;
        }
        // If aces > 0 here, it means we still have an Ace counted as 11
        return aces > 0;
    }

    get isPair() {
        return this.cards.length === 2 && this.cards[0].value === this.cards[1].value;
    }
}

class CardCounter {
    constructor() {
        this.runningCount = 0;
    }

    update(card) {
        this.runningCount += card.hiLoValue;
    }

    getTrueCount(remainingDecks) {
        return Math.round(this.runningCount / remainingDecks * 10) / 10; // Round to 1 decimal
    }

    reset() {
        this.runningCount = 0;
    }
}

class BasicStrategy {
    static getMove(playerHand, dealerUpCard) {
        const pVal = playerHand.value;
        const dVal = dealerUpCard.value;

        // 1. Pairs
        if (playerHand.isPair) {
            const pairVal = playerHand.cards[0].value;
            if (pairVal === 11) return 'P'; // Aces
            if (pairVal === 8) return 'P';
            if (pairVal === 2 || pairVal === 3) return (dVal >= 2 && dVal <= 7) ? 'P' : 'H';
            if (pairVal === 4) return (dVal >= 5 && dVal <= 6) ? 'P' : 'H';
            if (pairVal === 5) return (dVal >= 2 && dVal <= 9) ? 'D' : 'H';
            if (pairVal === 6) return (dVal >= 2 && dVal <= 6) ? 'P' : 'H';
            if (pairVal === 7) return (dVal >= 2 && dVal <= 7) ? 'P' : 'H';
            if (pairVal === 9) return (dVal === 7 || dVal === 10 || dVal === 11) ? 'S' : 'P';
            if (pairVal === 10) return 'S';
        }

        // 2. Soft
        if (playerHand.isSoft) {
            if (pVal <= 17) return (dVal >= 3 && dVal <= 6) ? 'D' : 'H';
            if (pVal === 18) {
                if (dVal >= 2 && dVal <= 6) return 'D';
                if (dVal >= 9 && dVal <= 11) return 'H';
                return 'S';
            }
            if (pVal >= 19) return 'S';
        }

        // 3. Hard
        if (pVal <= 8) return 'H';
        if (pVal === 9) return (dVal >= 3 && dVal <= 6) ? 'D' : 'H';
        if (pVal === 10) return (dVal >= 2 && dVal <= 9) ? 'D' : 'H';
        if (pVal === 11) return 'D';
        if (pVal === 12) return (dVal >= 4 && dVal <= 6) ? 'S' : 'H';
        if (pVal >= 13 && pVal <= 16) return (dVal >= 2 && dVal <= 6) ? 'S' : 'H';
        if (pVal >= 17) return 'S';

        return 'H';
    }
}

class Deviations {
    static getDeviation(playerHand, dealerUpCard, trueCount) {
        const pVal = playerHand.value;
        const dVal = dealerUpCard.value;

        // Illustrious 18 (Subset)
        if (pVal === 16 && dVal === 10 && trueCount >= 0) return 'S';
        if (pVal === 15 && dVal === 10 && trueCount >= 4) return 'S';
        if (playerHand.isPair && pVal === 20 && dVal === 5 && trueCount >= 5) return 'P';
        if (playerHand.isPair && pVal === 20 && dVal === 6 && trueCount >= 4) return 'P';
        if (pVal === 10 && !playerHand.isSoft && dVal === 10 && trueCount >= 4) return 'D';
        if (pVal === 12 && dVal === 3 && trueCount >= 2) return 'S';
        if (pVal === 12 && dVal === 4 && trueCount >= 3) return 'S';
        if (pVal === 11 && !playerHand.isSoft && dVal === 11 && trueCount >= 1) return 'D';
        if (pVal === 9 && !playerHand.isSoft && dVal === 2 && trueCount >= 1) return 'D';
        if (pVal === 10 && !playerHand.isSoft && dVal === 11 && trueCount >= 4) return 'D';
        if (pVal === 9 && !playerHand.isSoft && dVal === 7 && trueCount >= 3) return 'D';
        if (pVal === 16 && dVal === 9 && trueCount >= 5) return 'S';
        if (pVal === 13 && dVal === 2 && trueCount >= -1) return 'S';
        if (pVal === 12 && dVal === 5 && trueCount >= -2) return 'S';
        if (pVal === 12 && dVal === 6 && trueCount >= -1) return 'S';
        if (pVal === 13 && dVal === 3 && trueCount >= -2) return 'S';

        return null;
    }
}

class BettingStrategy {
    static getSuggestedBet(trueCount, unitSize = 10) {
        if (trueCount <= 1) return unitSize;
        if (trueCount < 2) return unitSize;
        if (trueCount < 3) return unitSize * 2;
        if (trueCount < 4) return unitSize * 4;
        if (trueCount < 5) return unitSize * 8;
        return unitSize * 12;
    }
}

class GameState {
    constructor() {
        this.deck = new Deck();
        this.counter = new CardCounter();
        this.playerHand = new Hand();
        this.dealerHand = new Hand();
        this.gameOver = true;
        this.message = "Welcome! Place a bet to deal.";
        this.mode = "coach";
        this.feedback = "";
        this.bankroll = 1000;
        this.trueCount = 0;
        this.suggestedMove = "";
        this.suggestedBet = 10;
    }

    newHand(betAmount) {
        if (this.deck.remainingDecks() < 1.5) {
            this.deck.reset();
            this.counter.reset();
            this.message = "Shoe reshuffled.";
        }

        this.playerHand = new Hand();
        this.dealerHand = new Hand();
        this.playerHand.bet = betAmount;

        // Deal
        const p1 = this.deck.deal();
        const d1 = this.deck.deal();
        const p2 = this.deck.deal();
        const d2 = this.deck.deal();

        this.playerHand.addCard(p1);
        this.playerHand.addCard(p2);
        this.dealerHand.addCard(d1);
        this.dealerHand.addCard(d2);

        // Update Count (Player sees p1, d1, p2)
        this.counter.update(p1);
        this.counter.update(d1);
        this.counter.update(p2);

        this.gameOver = false;
        this.updateSuggestions();

        if (this.playerHand.isBlackjack) {
            this.message = "Blackjack!";
            this.bankroll += betAmount * 1.5;
            this.gameOver = true;
            this.counter.update(d2); // Reveal hole card
        } else {
            this.message = "Your move.";
        }
    }

    hit() {
        if (this.gameOver) return;
        const card = this.deck.deal();
        this.playerHand.addCard(card);
        this.counter.update(card);

        if (this.playerHand.value > 21) {
            this.message = "Bust!";
            this.bankroll -= this.playerHand.bet;
            this.gameOver = true;
            this.counter.update(this.dealerHand.cards[1]); // Reveal hole card
        } else {
            this.updateSuggestions();
        }
    }

    stand() {
        if (this.gameOver) return;

        // Reveal hole card
        const holeCard = this.dealerHand.cards[1];
        this.counter.update(holeCard);

        // Dealer play
        while (this.dealerHand.value < 17) {
            const card = this.deck.deal();
            this.dealerHand.addCard(card);
            this.counter.update(card);
        }

        const pVal = this.playerHand.value;
        const dVal = this.dealerHand.value;

        if (dVal > 21) {
            this.message = "Dealer Busts! You Win.";
            this.bankroll += this.playerHand.bet;
        } else if (pVal > dVal) {
            this.message = "You Win!";
            this.bankroll += this.playerHand.bet;
        } else if (pVal < dVal) {
            this.message = "Dealer Wins.";
            this.bankroll -= this.playerHand.bet;
        } else {
            this.message = "Push.";
        }
        this.gameOver = true;
    }

    double() {
        if (this.gameOver) return;
        this.playerHand.bet *= 2;
        this.hit();
        if (!this.gameOver) this.stand();
    }

    updateSuggestions() {
        const remDecks = this.deck.remainingDecks();
        this.trueCount = this.counter.getTrueCount(remDecks);

        const dUp = this.dealerHand.cards[0];
        const basicMove = BasicStrategy.getMove(this.playerHand, dUp);
        const devMove = Deviations.getDeviation(this.playerHand, dUp, this.trueCount);

        this.suggestedMove = devMove || basicMove;
        this.suggestedBet = BettingStrategy.getSuggestedBet(this.trueCount);
    }
}

// --- UI Logic ---

const game = new GameState();

document.addEventListener('DOMContentLoaded', () => {
    const dealerCards = document.getElementById('dealer-cards');
    const playerCards = document.getElementById('player-cards');
    const dealerScore = document.getElementById('dealer-score');
    const playerScore = document.getElementById('player-score');
    const messageArea = document.getElementById('message-area');
    const feedbackArea = document.getElementById('feedback-area');
    const bankrollDisplay = document.getElementById('bankroll');
    const trueCountDisplay = document.getElementById('true-count');
    const btnRevealCount = document.getElementById('btn-reveal-count');
    const suggestionDisplay = document.getElementById('suggestion');
    const countBox = document.getElementById('count-box');
    const suggestionBox = document.getElementById('suggestion-box');

    const btnDeal = document.getElementById('btn-deal');
    const btnHit = document.getElementById('btn-hit');
    const btnStand = document.getElementById('btn-stand');
    const btnDouble = document.getElementById('btn-double');
    const betInput = document.getElementById('bet-input');
    const bettingControls = document.getElementById('betting-controls');
    const gameControls = document.getElementById('game-controls');

    const modeToggle = document.getElementById('mode-toggle');
    const modeLabel = document.getElementById('mode-label');

    // Initial Render
    updateUI();

    // Event Listeners
    btnDeal.addEventListener('click', () => {
        const bet = parseInt(betInput.value);

        // Test Mode Bet Check
        if (game.mode === 'test') {
            const suggested = BettingStrategy.getSuggestedBet(game.trueCount);
            if (bet !== suggested) {
                game.feedback = `Incorrect bet! Suggested: ${suggested}`;
            } else {
                game.feedback = "Correct bet size.";
            }
        } else {
            game.feedback = "";
        }

        // Reset revealed state
        trueCountDisplay.dataset.revealed = "false";
        trueCountDisplay.classList.add('masked');
        trueCountDisplay.textContent = "???";

        game.newHand(bet);
        updateUI();
    });

    btnRevealCount.addEventListener('click', () => {
        if (trueCountDisplay.dataset.revealed === "true") {
            trueCountDisplay.dataset.revealed = "false";
            trueCountDisplay.classList.add('masked');
            trueCountDisplay.textContent = "???";
        } else {
            trueCountDisplay.dataset.revealed = "true";
            trueCountDisplay.classList.remove('masked');
            trueCountDisplay.textContent = game.trueCount;
        }
    });

    btnHit.addEventListener('click', () => {
        checkMove('H');
        game.hit();
        updateUI();
    });

    btnStand.addEventListener('click', () => {
        checkMove('S');
        game.stand();
        updateUI();
    });

    btnDouble.addEventListener('click', () => {
        checkMove('D');
        game.double();
        updateUI();
    });

    modeToggle.addEventListener('change', () => {
        game.mode = game.mode === 'coach' ? 'test' : 'coach';
        updateUI();
    });

    function checkMove(move) {
        if (game.mode === 'test') {
            if (game.suggestedMove !== move) {
                game.feedback = `Mistake! Should have: ${game.suggestedMove}`;
            } else {
                game.feedback = "Correct move.";
            }
        }
    }

    function updateUI() {
        // Render Cards
        renderHand(dealerCards, game.dealerHand.cards, game.gameOver);
        renderHand(playerCards, game.playerHand.cards, true);

        // Scores
        dealerScore.textContent = game.dealerHand.value;
        playerScore.textContent = game.playerHand.value;

        // Text
        messageArea.textContent = game.message;
        feedbackArea.textContent = game.feedback;
        bankrollDisplay.textContent = `$${game.bankroll}`;

        // Mode
        if (game.mode === 'test') {
            modeLabel.textContent = "Test Mode";
            suggestionBox.style.visibility = 'hidden';
            countBox.style.visibility = 'visible';

            if (trueCountDisplay.dataset.revealed === "true") {
                trueCountDisplay.textContent = game.trueCount;
                trueCountDisplay.classList.remove('masked');
            } else {
                trueCountDisplay.textContent = "???";
                trueCountDisplay.classList.add('masked');
            }
        } else {
            modeLabel.textContent = "Coach Mode";
            countBox.style.visibility = 'visible';
            suggestionBox.style.visibility = 'visible';

            trueCountDisplay.textContent = game.trueCount;
            trueCountDisplay.classList.remove('masked');

            suggestionDisplay.textContent = `Move: ${game.suggestedMove} | Bet: ${game.suggestedBet}`;
        }

        // Controls
        if (game.gameOver) {
            bettingControls.classList.remove('hidden');
            gameControls.classList.add('hidden');
        } else {
            bettingControls.classList.add('hidden');
            gameControls.classList.remove('hidden');
        }
    }

    function renderHand(container, cards, revealAll) {
        container.innerHTML = '';
        cards.forEach((card, index) => {
            const cardEl = document.createElement('div');

            // Hidden card logic (Dealer's second card if game not over)
            if (!revealAll && index === 1) {
                cardEl.className = 'card';
                cardEl.classList.add('hidden-card');
                cardEl.innerHTML = '<div class="card-center">?</div>';
                cardEl.style.background = '#333';
                cardEl.style.color = '#555';
            } else {
                cardEl.className = `card ${getSuitColor(card.suit)}`;
                const rankSymbol = getRankSymbol(card.rank);
                const suitSymbol = getSuitSymbol(card.suit);

                cardEl.innerHTML = `
                    <div class="card-top">${rankSymbol}${suitSymbol}</div>
                    <div class="card-center">${suitSymbol}</div>
                    <div class="card-bottom">${rankSymbol}${suitSymbol}</div>
                `;
            }
            container.appendChild(cardEl);
        });
    }

    function getSuitColor(suit) {
        return (suit === Suit.HEARTS || suit === Suit.DIAMONDS) ? 'red' : 'black';
    }

    function getSuitSymbol(suit) {
        switch (suit) {
            case Suit.HEARTS: return '♥';
            case Suit.DIAMONDS: return '♦';
            case Suit.CLUBS: return '♣';
            case Suit.SPADES: return '♠';
            default: return '';
        }
    }

    function getRankSymbol(rank) {
        switch (rank) {
            case Rank.TWO: return '2';
            case Rank.THREE: return '3';
            case Rank.FOUR: return '4';
            case Rank.FIVE: return '5';
            case Rank.SIX: return '6';
            case Rank.SEVEN: return '7';
            case Rank.EIGHT: return '8';
            case Rank.NINE: return '9';
            case Rank.TEN: return '10';
            case Rank.JACK: return 'J';
            case Rank.QUEEN: return 'Q';
            case Rank.KING: return 'K';
            case Rank.ACE: return 'A';
            default: return rank;
        }
    }
});
