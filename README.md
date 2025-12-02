# DAO Voting dApp

A production-ready decentralized autonomous organization (DAO) voting application built with Next.js and Solidity.

## Demo

### Wallet Connection & Overview
![Wallet Connection](content/gifs/demo_2025_12_02_at_1_14_00_PM.gif)

### Creating a Proposal
![Creating Proposal](content/gifs/demo_2025_12_02_at_1_17_34_PM.gif)

### Voting on Proposals
![Voting Demo 1](content/gifs/demo_2025_12_02_at_2_36_04_PM.gif)

![Voting Demo 2](content/gifs/demo_2025_12_02_at_2_36_48_PM.gif)

### Real-time Updates
![Real-time Updates](content/gifs/demo_2025_12_02_at_2_37_32_PM.gif)

### Proposal Execution
![Proposal Execution](content/gifs/demo_2025_12_02_at_2_37_56_PM.gif)

### UI Interactions
![UI Interactions](content/gifs/demo_2025_12_02_at_2_38_05_PM.gif)

## Features

- **Create Proposals**: Submit governance proposals with custom voting durations
- **Democratic Voting**: Vote for or against proposals
- **Proposal Execution**: Execute passed proposals after voting period ends
- **Real-time Updates**: Live proposal updates using contract events
- **Modern UI**: Beautiful glassmorphic design with smooth animations
- **Wallet Integration**: Connect with MetaMask, Rainbow, and other popular wallets

## Tech Stack

### Smart Contract
- **Solidity** ^0.8.28
- **Hardhat** 2.22.17
- **Ethers** v6

### Frontend
- **Next.js** 15 (App Router)
- **React** 19
- **TypeScript**
- **Wagmi** v2 (Ethereum interactions)
- **RainbowKit** (Wallet connection)
- **Shadcn UI** (Component library)
- **Tailwind CSS** (Styling)

## Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- MetaMask or compatible Web3 wallet

### Installation

1. **Clone the repository**
```bash
cd dao-voting-dapp
```

2. **Install contract dependencies**
```bash
cd packages/contract
npm install
```

3. **Install frontend dependencies**
```bash
cd ../frontend
npm install
```

### Running Locally

1. **Start Hardhat local node** (in terminal 1)
```bash
cd packages/contract
npx hardhat node
```

2. **Deploy the contract** (in terminal 2)
```bash
cd packages/contract
npx hardhat run scripts/deploy.js --network localhost
```

Note the deployed contract address (should be `0x5FbDB2315678afecb367f032d93F642f64180aa3`)

3. **Start the frontend** (in terminal 3)
```bash
cd packages/frontend
npm run dev
```

4. **Open your browser**
Navigate to `http://localhost:3000`

5. **Connect your wallet**
- Click "Connect Wallet" in the top right
- Select your wallet (MetaMask, Rainbow, etc.)
- **Important**: Switch to "Localhost 8545" network in MetaMask
- Import a test account from Hardhat (use private key from terminal 1)

### Test Accounts

Hardhat provides test accounts with 10,000 ETH each. Import these into MetaMask:

```
Account #0: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

Account #1: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

## Smart Contract

### DAOVoting.sol

The main contract implements:

- `createProposal(description, durationInMinutes)`: Create a new proposal
- `vote(proposalId, support)`: Vote on a proposal (true = for, false = against)
- `executeProposal(proposalId)`: Execute a passed proposal
- `getProposal(proposalId)`: Get proposal details

### Contract Address

- **Local Network**: `0x5FbDB2315678afecb367f032d93F642f64180aa3`
- **Sepolia Testnet**: Deploy using your own RPC URL

## Usage Guide

### Creating a Proposal

1. Connect your wallet
2. Fill in the "Create New Proposal" form
3. Set a duration (in minutes)
4. Click "Submit Proposal"
5. Confirm the transaction

### Voting

1. Find an active proposal
2. Click "Vote For" or "Vote Against"
3. Confirm the transaction
4. Watch the vote count update in real-time

### Executing a Proposal

1. Wait for the voting period to end
2. If proposal passed (more votes for than against)
3. Click "Execute Proposal"
4. Confirm the transaction

## Project Structure

```
dao-voting-dapp/
├── packages/
│   ├── contract/           # Hardhat project
│   │   ├── contracts/      # Solidity contracts
│   │   ├── scripts/        # Deployment scripts
│   │   ├── test/           # Contract tests
│   │   └── hardhat.config.js
│   └── frontend/           # Next.js application
│       ├── app/            # Next.js app router
│       ├── components/     # React components
│       ├── lib/            # Utilities & contract config
│       └── public/         # Static assets
```

## Deployment to Sepolia

1. **Get Sepolia ETH** from a faucet
2. **Update hardhat.config.js**:
```javascript
networks: {
  sepolia: {
    url: `https://sepolia.infura.io/v3/YOUR_INFURA_KEY`,
    accounts: [process.env.PRIVATE_KEY]
  }
}
```

3. **Deploy**:
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

4. **Update frontend contract address** in `lib/contract.ts`

## Security Considerations

- ✅ Production-ready contract code
- ✅ No reentrancy vulnerabilities
- ✅ Proper access control
- ✅ Event logging for transparency
- ⚠️ For testnet/demo purposes - conduct professional audit before mainnet

## License

MIT

## Contributing

Pull requests welcome! Please ensure tests pass before submitting.

---

Built with ❤️ using Next.js, Hardhat, and RainbowKit
