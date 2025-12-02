import { createPublicClient, http, defineChain } from "viem";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import { NextResponse } from "next/server";

// Hardhat localhost chain with correct chainId 31337
const hardhatLocalhost = defineChain({
  id: 31337,
  name: "Localhost",
  nativeCurrency: {
    decimals: 18,
    name: "Ether",
    symbol: "ETH",
  },
  rpcUrls: {
    default: { http: ["http://127.0.0.1:8545"] },
  },
});

const client = createPublicClient({
  chain: hardhatLocalhost,
  transport: http("http://127.0.0.1:8545"),
});

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const proposal = await client.readContract({
      address: CONTRACT_ADDRESS,
      abi: CONTRACT_ABI,
      functionName: "getProposal",
      args: [BigInt(id)],
    });

    // Properly serialize BigInt values and structure the response
    const serializedProposal = {
      id: proposal.id.toString(),
      description: proposal.description,
      votesFor: proposal.votesFor.toString(),
      votesAgainst: proposal.votesAgainst.toString(),
      deadline: proposal.deadline.toString(),
      executed: proposal.executed,
      proposer: proposal.proposer,
    };

    console.log(`[API] Proposal ${id}:`, serializedProposal);

    return NextResponse.json(serializedProposal);
  } catch (error) {
    console.error(`[API] Error fetching proposal ${id}:`, error);
    return NextResponse.json({ error: "Failed to fetch proposal" }, { status: 500 });
  }
}
