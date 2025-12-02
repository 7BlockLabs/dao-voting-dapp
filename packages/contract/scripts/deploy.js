const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();

    console.log("Deploying contracts with the account:", deployer.address);

    const DAOVoting = await hre.ethers.getContractFactory("DAOVoting");
    const daoVoting = await DAOVoting.deploy();

    await daoVoting.waitForDeployment();

    console.log("DAOVoting deployed to:", await daoVoting.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
