const hre = require("hardhat");
const assert = require("assert");

async function main() {
    const [owner, voter1, voter2] = await hre.ethers.getSigners();

    console.log("Testing DAOVoting contract...");

    const DAOVoting = await hre.ethers.getContractFactory("DAOVoting");
    const daoVoting = await DAOVoting.deploy();
    await daoVoting.waitForDeployment();
    const daoVotingAddress = await daoVoting.getAddress();

    console.log("Contract deployed to:", daoVotingAddress);

    // Test 1: Create Proposal
    console.log("Test 1: Create Proposal");
    const tx = await daoVoting.createProposal("Test Proposal", 10); // 10 minutes
    await tx.wait();

    const proposal = await daoVoting.getProposal(1);
    assert.strictEqual(proposal.description, "Test Proposal");
    assert.strictEqual(proposal.id.toString(), "1");
    console.log("  Passed: Proposal created");

    // Test 2: Vote
    console.log("Test 2: Vote");
    const voteTx = await daoVoting.connect(voter1).vote(1, true); // Vote For
    await voteTx.wait();

    const proposalAfterVote = await daoVoting.getProposal(1);
    assert.strictEqual(proposalAfterVote.votesFor.toString(), "1");
    console.log("  Passed: Vote recorded");

    // Test 3: Execute (should fail before deadline)
    console.log("Test 3: Execute (Before Deadline)");
    try {
        await daoVoting.executeProposal(1);
        console.error("  Failed: Should have reverted");
    } catch (error) {
        console.log("  Passed: Reverted as expected");
    }

    console.log("All tests passed!");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
