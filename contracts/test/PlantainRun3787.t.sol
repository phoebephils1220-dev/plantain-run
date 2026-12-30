// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test, Actor} from "@goodbuild/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

interface PaymentObserver { function onFixturePayment() external; }

contract CallbackDollar is ERC20 {
    PaymentObserver private observer;
    uint256 public callbacks;

    constructor() ERC20("Test Dollar", "TEST") {}
    function mint(address to, uint256 amount) external { _mint(to, amount); }
    function observe(PaymentObserver next) external { observer = next; }

    function _update(address from, address to, uint256 amount) internal override {
        super._update(from, to, amount);
        PaymentObserver next = observer;
        if (address(next) != address(0)) {
            delete observer;
            ++callbacks;
            next.onFixturePayment();
        }
    }
}

import {PlantainRun3787} from "../PlantainRun3787.sol";

contract PlantainRun3787Test is Test, PaymentObserver {
    CallbackDollar private gd;
    PlantainRun3787 private app;
    Actor private guest;
    Actor private another;
    bool private nestedBlocked;

    function setUp() public {
        gd = new CallbackDollar();
        app = new PlantainRun3787(gd, address(this));
        guest = newActor();
        another = newActor();
        gd.mint(address(this), 10000 ether);
        gd.mint(address(guest), 10000 ether);
        gd.approve(address(app), 10000 ether);
        
    }

    function testExploitUnauthorizedCall() public {
        app.buyShields();
        expectRevert(guest, address(app), abi.encodeCall(app.collect, ()), "only the owner collects");
        expectRevert(guest, address(app), abi.encodeCall(app.saveRun, (10, 1)), "you cannot use shields you don't have");
        assertEq(app.shieldsOf(address(this)), 3, "three shields");
    }

    function testExploitReentrancy() public {
        gd.observe(this);
        app.buyShields();
        assertEq(gd.callbacks(), 1, "ERC20 observer ran during payment");
        assertTrue(nestedBlocked, "the nested operation was blocked");
        assertEq(app.takings(), 15 ether, "paid once");
    }

    function onFixturePayment() external {
        require(msg.sender == address(gd));
        try app.buyShields() {} catch { nestedBlocked = true; }
    }

    function testOwnerIsTheWalletPassedIn() public {
        assertEq(app.publisher(), address(this), "the wallet passed in is the publisher");
    }

    
}
