// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

import {GoodBuildContext} from "./goodbuild/GoodBuildContext.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

error AlreadySetUp();
error NotForThisWallet();
error CheckTheDetails();
error NotOpenRightNow();
error AlreadyDone();
error NothingToCollect();

abstract contract StudioApp is ReentrancyGuard, GoodBuildContext {
    using SafeERC20 for IERC20;

    IERC20 public immutable gd;
    /// The person this app belongs to: their own wallet, passed in, because GoodBuild's daily contract deploys it.
    address public publisher;
    /// G$ this app holds for people. Never more than its balance.
    uint256 public held;

    event MoneyIn(address indexed from, uint256 amount);
    event MoneyOut(address indexed to, uint256 amount);

    constructor(IERC20 gd_, address publisher_) {
        gd = gd_;
        if (publisher_ != address(0)) _start(publisher_);
    }

    /// Runs only while a pointer to the master is being created: a contract has no code until its creation ends.
    function setUp(address publisher_) external {
        if (address(this).code.length != 0 || publisher_ == address(0)) revert AlreadySetUp();
        _start(publisher_);
    }

    function _start(address publisher_) private {
        publisher = publisher_;
        _begin();
    }

    function _begin() internal virtual {}

    modifier onlyPublisher() {
        if (_msgSender() != publisher) revert NotForThisWallet();
        _;
    }

    function _take(uint256 amount) internal {
        if (amount == 0) revert CheckTheDetails();
        held += amount;
        emit MoneyIn(_msgSender(), amount);
        gd.safeTransferFrom(_msgSender(), address(this), amount);
    }

    function _give(address to, uint256 amount) internal {
        if (amount == 0) return;
        held -= amount;
        emit MoneyOut(to, amount);
        gd.safeTransfer(to, amount);
    }

    function _words(string calldata text) internal pure {
        if (bytes(text).length == 0 || bytes(text).length > 96) revert CheckTheDetails();
    }

    /// Longer writing: a page, a pitch, a message.
    function _long(string calldata text) internal pure {
        if (bytes(text).length == 0 || bytes(text).length > 280) revert CheckTheDetails();
    }

    /// Which records a page holds, newest first: the place after its newest one, and how many it has.
    function _page(uint256 count, uint256 back, uint256 size) internal pure returns (uint256 top, uint256 shown) {
        top = back > count / size ? 0 : count - back * size;
        shown = _min(top, size);
    }

    function _pages(uint256 count, uint256 size) internal pure returns (uint256) { return count == 0 ? 1 : (count + size - 1) / size; }

    function _min(uint256 a, uint256 b) internal pure returns (uint256) {
        return a < b ? a : b;
    }
}

contract PlantainRun3787 is StudioApp {
    constructor(IERC20 gd_, address publisher_) StudioApp(gd_, publisher_) {}

    error NotEnoughShields();

    struct Score { address who; uint256 best; }
    struct Look { uint256 time; uint256 runs; uint256 best; uint256 shields; uint256 takings; Score[] board; }

    uint256 public constant PACK = 15 ether;
    uint256 public runs;
    uint256 public takings;
    Score[] private board;
    /// Other apps may read this: anyone's best run in this game.
    mapping(address => uint256) public bestOf;
    mapping(address => uint256) public shieldsOf;

    function buyShields() external nonReentrant {
        shieldsOf[_msgSender()] += 3;
        takings += PACK;
        _take(PACK);
    }

    /// A score comes from the player's own phone, so it's for fun: nothing is ever paid out on it.
    function saveRun(uint256 score, uint256 used) external {
        address me = _msgSender();
        if (score == 0 || score > 100000) revert CheckTheDetails();
        if (used > shieldsOf[me]) revert NotEnoughShields();
        shieldsOf[me] -= used;
        ++runs;
        if (score <= bestOf[me]) return;
        bestOf[me] = score;
        uint256 at = board.length;
        for (uint256 i; i < board.length; ++i) if (board[i].who == me) at = i;
        if (at == board.length) {
            if (at < 10) board.push(Score(me, score));
            else if (score > board[9].best) at = 9;
            else return;
        }
        while (at != 0 && board[at - 1].best < score) { board[at] = board[at - 1]; --at; }
        board[at] = Score(me, score);
    }

    function collect() external onlyPublisher nonReentrant {
        uint256 out = takings;
        if (out == 0) revert NothingToCollect();
        takings = 0;
        _give(publisher, out);
    }

    function look(address user) external view returns (Look memory) {
        return Look(block.timestamp, runs, bestOf[user], shieldsOf[user], takings, board);
    }
}
