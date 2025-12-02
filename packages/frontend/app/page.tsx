"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useReadContract, useWriteContract, useWatchContractEvent, useAccount, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "@/lib/contract";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";
import { formatDistanceToNow } from "date-fns";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Rocket, 
  Vote, 
  Plus,
  TrendingUp,
  Users,
  Loader2,
  AlertCircle,
  CheckCheck,
  BarChart3,
  Waves
} from "lucide-react";

interface Proposal {
  id: string;
  description: string;
  votesFor: string;
  votesAgainst: string;
  deadline: string;
  executed: boolean;
  proposer: string;
}

export default function Home() {
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState("10");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [votingProposalId, setVotingProposalId] = useState<string | null>(null);
  const [executingProposalId, setExecutingProposalId] = useState<string | null>(null);
  const [isLoadingProposals, setIsLoadingProposals] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "active" | "executed">("all");

  const { address, isConnected, chain, status: accountStatus } = useAccount();

  const { data: proposalCount, isLoading: isLoadingCount, error: proposalCountError, refetch: refetchProposalCount } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    functionName: "proposalCount",
  });

  // === CONNECTION DEBUG LOGGING ===
  useEffect(() => {
    console.log("🔗 [ACCOUNT STATE]", {
      address,
      isConnected,
      chain: chain?.name,
      chainId: chain?.id,
      accountStatus,
    });
  }, [address, isConnected, chain, accountStatus]);

  useEffect(() => {
    console.log("📊 [PROPOSAL COUNT]", {
      proposalCount: proposalCount?.toString(),
      isLoadingCount,
      error: proposalCountError?.message,
    });
  }, [proposalCount, isLoadingCount, proposalCountError]);

  const { 
    writeContract: createProposal, 
    isPending: isCreatingProposal, 
    data: createProposalHash,
    error: createProposalError,
    status: createProposalStatus,
    reset: resetCreateProposal
  } = useWriteContract();
  const { 
    writeContract: vote, 
    isPending: isVoting, 
    data: voteHash,
    error: voteError,
    status: voteStatus 
  } = useWriteContract();
  const { 
    writeContract: executeProposal, 
    isPending: isExecuting, 
    data: executeHash,
    error: executeError,
    status: executeStatus 
  } = useWriteContract();

  // Wait for transaction confirmations
  const { 
    isLoading: isConfirmingCreate, 
    isSuccess: isCreateConfirmed,
    error: createConfirmError,
    status: createConfirmStatus 
  } = useWaitForTransactionReceipt({
    hash: createProposalHash,
  });
  const { 
    isLoading: isConfirmingVote, 
    isSuccess: isVoteConfirmed,
    error: voteConfirmError 
  } = useWaitForTransactionReceipt({
    hash: voteHash,
  });
  const { 
    isLoading: isConfirmingExecute, 
    isSuccess: isExecuteConfirmed,
    error: executeConfirmError 
  } = useWaitForTransactionReceipt({
    hash: executeHash,
  });

  // === DEBUG LOGGING ===
  useEffect(() => {
    console.log("🔵 [CREATE PROPOSAL STATE]", {
      isCreatingProposal,
      createProposalHash,
      createProposalError: createProposalError?.message,
      createProposalStatus,
      isConfirmingCreate,
      isCreateConfirmed,
      createConfirmError: createConfirmError?.message,
      createConfirmStatus,
      isCreating,
    });
  }, [isCreatingProposal, createProposalHash, createProposalError, createProposalStatus, isConfirmingCreate, isCreateConfirmed, createConfirmError, createConfirmStatus, isCreating]);

  useEffect(() => {
    if (createProposalError) {
      console.error("❌ [CREATE PROPOSAL ERROR]", createProposalError);
      setIsCreating(false);
    }
  }, [createProposalError]);

  useWatchContractEvent({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    eventName: "ProposalCreated",
    onLogs(logs) {
      console.log("🎉 [EVENT] ProposalCreated received!", logs);
      console.log("🔄 [EVENT] Refetching proposal count...");
      refetchProposalCount();
      setRefreshKey((prev) => prev + 1);
    },
  });

  useWatchContractEvent({
    address: CONTRACT_ADDRESS,
    abi: CONTRACT_ABI,
    eventName: "Voted",
    onLogs(logs) {
      console.log("🗳️ [EVENT] Voted received!", logs);
      setRefreshKey((prev) => prev + 1);
    },
  });

  // Refresh proposals when transactions are confirmed
  useEffect(() => {
    console.log("✅ [CREATE CONFIRMED EFFECT] isCreateConfirmed:", isCreateConfirmed);
    if (isCreateConfirmed) {
      console.log("✅ [CREATE CONFIRMED] Transaction confirmed! Refreshing proposals...");
      console.log("🔄 [CREATE CONFIRMED] Refetching proposal count...");
      refetchProposalCount();
      setRefreshKey((prev) => prev + 1);
      setDescription("");
      setDuration("10");
      setIsCreating(false);
      resetCreateProposal();
    }
  }, [isCreateConfirmed]);

  useEffect(() => {
    if (isVoteConfirmed) {
      console.log("✅ [VOTE CONFIRMED] Transaction confirmed!");
      refetchProposalCount();
      setRefreshKey((prev) => prev + 1);
      setVotingProposalId(null);
    }
  }, [isVoteConfirmed]);

  useEffect(() => {
    if (isExecuteConfirmed) {
      console.log("✅ [EXECUTE CONFIRMED] Transaction confirmed!");
      refetchProposalCount();
      setRefreshKey((prev) => prev + 1);
      setExecutingProposalId(null);
    }
  }, [isExecuteConfirmed]);

  useEffect(() => {
    const fetchProposals = async () => {
      console.log("📋 [FETCH PROPOSALS] Starting fetch...", { proposalCount, refreshKey });
      if (!proposalCount) {
        console.log("📋 [FETCH PROPOSALS] No proposalCount yet, skipping");
        return;
      }
      setIsLoadingProposals(true);
      try {
        const count = Number(proposalCount);
        console.log("📋 [FETCH PROPOSALS] Fetching", count, "proposals...");
        const proposalPromises = [];
        
        for (let i = 1; i <= count; i++) {
          proposalPromises.push(
            fetch(`/api/proposal/${i}`).then((res) => res.json())
          );
        }

        const fetchedProposals = await Promise.all(proposalPromises);
        console.log("📋 [FETCH PROPOSALS] Fetched proposals:", fetchedProposals);
        setProposals(fetchedProposals.filter(Boolean));
      } catch (error) {
        console.error("❌ [FETCH PROPOSALS] Error:", error);
      } finally {
        setIsLoadingProposals(false);
      }
    };

    fetchProposals();
  }, [proposalCount, refreshKey]);

  const handleCreateProposal = async () => {
    console.log("🚀 [HANDLE CREATE] Starting proposal creation...");
    console.log("🚀 [HANDLE CREATE] Description:", description);
    console.log("🚀 [HANDLE CREATE] Duration:", duration);
    console.log("🚀 [HANDLE CREATE] Contract Address:", CONTRACT_ADDRESS);
    console.log("🚀 [HANDLE CREATE] Connected Address:", address);
    console.log("🚀 [HANDLE CREATE] Is Connected:", isConnected);
    
    if (!description || !duration) {
      console.warn("⚠️ [HANDLE CREATE] Missing description or duration");
      return;
    }
    
    // Reset any previous error state
    resetCreateProposal();
    setIsCreating(true);
    
    try {
      console.log("📤 [HANDLE CREATE] Calling writeContract...");
      const result = createProposal({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "createProposal",
        args: [description, BigInt(duration)],
      });
      console.log("📤 [HANDLE CREATE] writeContract called, result:", result);
      // Form will be cleared when transaction is confirmed via useEffect
    } catch (error) {
      console.error("❌ [HANDLE CREATE] Caught error:", error);
      setIsCreating(false);
    }
  };

  const handleVote = async (proposalId: string, support: boolean) => {
    setVotingProposalId(proposalId);
    try {
      vote({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "vote",
        args: [BigInt(proposalId), support],
      });
      // State will be reset when transaction is confirmed via useEffect
    } catch (error) {
      console.error("Error voting:", error);
      setVotingProposalId(null);
    }
  };

  const handleExecute = async (proposalId: string) => {
    setExecutingProposalId(proposalId);
    try {
      executeProposal({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "executeProposal",
        args: [BigInt(proposalId)],
      });
      // State will be reset when transaction is confirmed via useEffect
    } catch (error) {
      console.error("Error executing proposal:", error);
      setExecutingProposalId(null);
    }
  };

  const isActive = (deadline: string) => {
    return Date.now() < Number(deadline) * 1000;
  };

  const getProgress = (votesFor: string, votesAgainst: string) => {
    const total = Number(votesFor) + Number(votesAgainst);
    if (total === 0) return 50;
    return (Number(votesFor) / total) * 100;
  };

  const filteredProposals = proposals.filter((proposal) => {
    if (activeTab === "active") return isActive(proposal.deadline) && !proposal.executed;
    if (activeTab === "executed") return proposal.executed;
    return true;
  });

  const totalVotes = proposals.reduce(
    (acc, p) => acc + Number(p.votesFor) + Number(p.votesAgainst),
    0
  );

  return (
    <main className="min-h-screen p-4 sm:p-6 lg:p-8 bg-gradient-to-b from-[#021526] via-[#03346E]/20 to-[#021526]">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="mb-8 lg:mb-12">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-3 rounded-2xl bg-[#03346E]/50 border border-[#6EACDA]/30">
                  <Waves className="w-8 h-8 text-[#6EACDA]" />
                </div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold gradient-text animate-float">
                  DAO Governance
                </h1>
              </div>
              <p className="text-[#6EACDA]/80 text-base sm:text-lg max-w-2xl">
                Participate in decentralized decision making. Create proposals, vote on initiatives, and shape the future together.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <ConnectButton />
            </div>
          </div>

          {/* Connection Warning */}
          {!isConnected && (
            <div className="glass-card border-[#E2E2B6]/30 p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#E2E2B6] mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-[#E2E2B6] font-semibold mb-1">Connect Your Wallet</h3>
                  <p className="text-[#E2E2B6]/70 text-sm">
                    Please connect your wallet to create proposals and participate in voting.
                  </p>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 lg:mb-12">
          <Card className="glass-card border-[#6EACDA]/20 hover:border-[#6EACDA]/40 transition-all duration-300 group">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#6EACDA] text-xs sm:text-sm font-medium uppercase tracking-wide">
                  Total Proposals
                </CardTitle>
                <BarChart3 className="w-5 h-5 text-[#6EACDA] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-[#E2E2B6] mb-1">
                {isLoadingCount ? (
                  <Loader2 className="w-8 h-8 animate-spin text-[#6EACDA]" />
                ) : (
                  proposalCount ? Number(proposalCount) : 0
                )}
              </div>
              <p className="text-[#6EACDA]/60 text-xs">All time</p>
            </CardContent>
          </Card>
          
          <Card className="glass-card border-[#6EACDA]/20 hover:border-[#6EACDA]/40 transition-all duration-300 group">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#6EACDA] text-xs sm:text-sm font-medium uppercase tracking-wide">
                  Active
                </CardTitle>
                <Clock className="w-5 h-5 text-[#6EACDA] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-[#E2E2B6] mb-1">
                {proposals.filter((p) => isActive(p.deadline) && !p.executed).length}
              </div>
              <p className="text-[#6EACDA]/60 text-xs">Open for voting</p>
            </CardContent>
          </Card>

          <Card className="glass-card border-[#E2E2B6]/20 hover:border-[#E2E2B6]/40 transition-all duration-300 group">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#E2E2B6] text-xs sm:text-sm font-medium uppercase tracking-wide">
                  Executed
                </CardTitle>
                <CheckCheck className="w-5 h-5 text-[#E2E2B6] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-[#E2E2B6] mb-1">
                {proposals.filter((p) => p.executed).length}
              </div>
              <p className="text-[#6EACDA]/60 text-xs">Completed</p>
            </CardContent>
          </Card>

          <Card className="glass-card border-[#6EACDA]/20 hover:border-[#6EACDA]/40 transition-all duration-300 group">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#6EACDA] text-xs sm:text-sm font-medium uppercase tracking-wide">
                  Total Votes
                </CardTitle>
                <Users className="w-5 h-5 text-[#6EACDA] opacity-50 group-hover:opacity-100 transition-opacity" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl sm:text-4xl font-bold text-[#E2E2B6] mb-1">
                {totalVotes}
              </div>
              <p className="text-[#6EACDA]/60 text-xs">Community engagement</p>
            </CardContent>
          </Card>
        </div>

        {/* Create Proposal */}
        <Card className="glass-card border-[#6EACDA]/30 mb-8 lg:mb-12 hover:border-[#6EACDA]/50 transition-all duration-300">
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl text-[#E2E2B6] flex items-center gap-2 sm:gap-3">
              <div className="p-2 rounded-lg bg-[#03346E]/50">
                <Plus className="w-5 h-5 sm:w-6 sm:h-6 text-[#6EACDA]" />
              </div>
              Create New Proposal
            </CardTitle>
            <CardDescription className="text-[#6EACDA]/60 text-sm sm:text-base">
              Submit a proposal for the DAO community to vote on
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <label className="text-[#6EACDA] text-sm font-semibold mb-2 block flex items-center gap-2">
                <span>Proposal Description</span>
                <span className="text-red-400">*</span>
              </label>
              <Textarea
                placeholder="Describe your proposal in detail. What changes do you want to make? Why should the DAO support this?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!isConnected || isCreating}
                className="bg-[#03346E]/30 border-[#6EACDA]/20 text-[#E2E2B6] placeholder:text-[#6EACDA]/30 min-h-[120px] focus:border-[#6EACDA] focus:ring-[#6EACDA] disabled:opacity-50 disabled:cursor-not-allowed resize-none"
              />
              <p className="text-xs text-[#6EACDA]/50 flex items-center gap-1">
                {description.length} / 500 characters
              </p>
            </div>
            
            <div className="space-y-2">
              <label className="text-[#6EACDA] text-sm font-semibold mb-2 block flex items-center gap-2">
                <span>Voting Duration (minutes)</span>
                <span className="text-red-400">*</span>
              </label>
              <Input
                type="number"
                min="1"
                max="10080"
                placeholder="10"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                disabled={!isConnected || isCreating}
                className="bg-[#03346E]/30 border-[#6EACDA]/20 text-[#E2E2B6] placeholder:text-[#6EACDA]/30 focus:border-[#6EACDA] focus:ring-[#6EACDA] disabled:opacity-50 disabled:cursor-not-allowed"
              />
              <p className="text-xs text-[#6EACDA]/50">
                Recommended: 10-60 minutes for testing, 1440 minutes (24h) for production
              </p>
            </div>

            <Button
              onClick={handleCreateProposal}
              disabled={!isConnected || !description.trim() || !duration || isCreating || isCreatingProposal || isConfirmingCreate}
              className="w-full bg-gradient-to-r from-[#03346E] to-[#6EACDA] hover:from-[#044a8c] hover:to-[#8fc2e6] text-[#E2E2B6] font-semibold py-6 text-base sm:text-lg shadow-lg shadow-[#03346E]/50 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
            >
              {isCreatingProposal ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Confirm in Wallet...
                </>
              ) : isConfirmingCreate ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Proposal...
                </>
              ) : (
                <>
                  <Rocket className="mr-2 h-5 w-5" />
                  Submit Proposal
                </>
              )}
            </Button>

            {!isConnected && (
              <p className="text-center text-[#E2E2B6]/70 text-sm flex items-center justify-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Connect your wallet to create a proposal
              </p>
            )}
          </CardContent>
        </Card>

        {/* Proposals List */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#E2E2B6] flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#03346E]/50">
                <TrendingUp className="w-6 h-6 sm:w-8 sm:h-8 text-[#6EACDA]" />
              </div>
              Proposals
            </h2>

            {/* Tab Navigation */}
            <div className="flex items-center gap-2 p-1 rounded-lg bg-[#03346E]/30 border border-[#6EACDA]/20">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  activeTab === "all"
                    ? "bg-[#6EACDA] text-[#021526] shadow-lg"
                    : "text-[#6EACDA]/60 hover:text-[#6EACDA]"
                }`}
              >
                All ({proposals.length})
              </button>
              <button
                onClick={() => setActiveTab("active")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  activeTab === "active"
                    ? "bg-[#6EACDA] text-[#021526] shadow-lg"
                    : "text-[#6EACDA]/60 hover:text-[#6EACDA]"
                }`}
              >
                Active ({proposals.filter((p) => isActive(p.deadline) && !p.executed).length})
              </button>
              <button
                onClick={() => setActiveTab("executed")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                  activeTab === "executed"
                    ? "bg-[#E2E2B6] text-[#021526] shadow-lg"
                    : "text-[#6EACDA]/60 hover:text-[#6EACDA]"
                }`}
              >
                Executed ({proposals.filter((p) => p.executed).length})
              </button>
            </div>
          </div>

          {/* Loading State */}
          {isLoadingProposals && (
            <Card className="glass-card border-[#6EACDA]/10">
              <CardContent className="py-16 text-center">
                <Loader2 className="w-12 h-12 animate-spin text-[#6EACDA] mx-auto mb-4" />
                <p className="text-[#6EACDA]/60 text-lg">Loading proposals...</p>
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {!isLoadingProposals && filteredProposals.length === 0 && (
            <Card className="glass-card border-[#6EACDA]/10">
              <CardContent className="py-16 text-center">
                <div className="w-20 h-20 rounded-full bg-[#03346E]/30 flex items-center justify-center mx-auto mb-4">
                  <Vote className="w-10 h-10 text-[#6EACDA]/50" />
                </div>
                <h3 className="text-xl font-semibold text-[#E2E2B6] mb-2">
                  {activeTab === "all" && "No proposals yet"}
                  {activeTab === "active" && "No active proposals"}
                  {activeTab === "executed" && "No executed proposals"}
                </h3>
                <p className="text-[#6EACDA]/60 text-base max-w-md mx-auto mb-6">
                  {activeTab === "all" && "Be the first to create a proposal and start shaping the future of this DAO!"}
                  {activeTab === "active" && "There are no proposals currently open for voting. Check back soon or create one!"}
                  {activeTab === "executed" && "No proposals have been executed yet. Vote on active proposals to see them here!"}
                </p>
                {activeTab === "all" && isConnected && (
                  <Button
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    className="bg-gradient-to-r from-[#03346E] to-[#6EACDA] hover:from-[#044a8c] hover:to-[#8fc2e6] text-[#E2E2B6]"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create First Proposal
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Proposals */}
          {!isLoadingProposals && filteredProposals.length > 0 && (
            filteredProposals
              .slice()
              .reverse()
              .map((proposal) => {
                const active = isActive(proposal.deadline);
                const progress = getProgress(proposal.votesFor, proposal.votesAgainst);
                const isVotingOnThis = votingProposalId === proposal.id;
                const isExecutingThis = executingProposalId === proposal.id;
                const totalVotesOnProposal = Number(proposal.votesFor) + Number(proposal.votesAgainst);

                return (
                  <Card
                    key={Number(proposal.id)}
                    className="glass-card border-[#6EACDA]/20 hover:border-[#6EACDA]/40 transition-all duration-300 hover:shadow-xl hover:shadow-[#6EACDA]/10"
                  >
                    <CardHeader>
                      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-4">
                        <div className="flex-1 w-full">
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-3">
                            <CardTitle className="text-lg sm:text-xl text-[#E2E2B6] font-bold">
                              Proposal #{Number(proposal.id)}
                            </CardTitle>
                            {active && !proposal.executed && (
                              <Badge className="bg-[#6EACDA]/20 text-[#6EACDA] border-[#6EACDA]/30 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                Active
                              </Badge>
                            )}
                            {!active && !proposal.executed && (
                              <Badge className="bg-[#E2E2B6]/20 text-[#E2E2B6] border-[#E2E2B6]/30">
                                <Clock className="w-3 h-3 mr-1" />
                                Ended
                              </Badge>
                            )}
                            {proposal.executed && (
                              <Badge className="bg-[#E2E2B6]/20 text-[#E2E2B6] border-[#E2E2B6]/30 flex items-center gap-1">
                                <CheckCheck className="w-3 h-3" />
                                Executed
                              </Badge>
                            )}
                            {Number(proposal.votesFor) > Number(proposal.votesAgainst) && !active && !proposal.executed && (
                              <Badge className="bg-[#6EACDA]/20 text-[#6EACDA] border-[#6EACDA]/30">
                                Passed
                              </Badge>
                            )}
                            {Number(proposal.votesAgainst) > Number(proposal.votesFor) && !active && (
                              <Badge className="bg-red-500/20 text-red-300 border-red-500/30">
                                Rejected
                              </Badge>
                            )}
                          </div>
                          <p className="text-[#E2E2B6]/90 text-sm sm:text-base leading-relaxed mb-4">
                            {proposal.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#6EACDA]/60">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          Proposed by:
                        </span>
                        <code className="bg-[#03346E]/30 px-2 py-1 rounded text-xs font-mono text-[#6EACDA]">
                          {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}
                        </code>
                        <span className="hidden sm:inline">•</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {active
                            ? `Ends ${formatDistanceToNow(Number(proposal.deadline) * 1000, {
                                addSuffix: true,
                              })}`
                            : `Ended ${formatDistanceToNow(Number(proposal.deadline) * 1000, {
                                addSuffix: true,
                              })}`}
                        </span>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-5">
                      {/* Vote Progress */}
                      <div className="space-y-3">
                        <div className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-[#6EACDA]"></div>
                            <span className="text-[#6EACDA] flex items-center gap-1 font-medium">
                              <CheckCircle2 className="w-4 h-4" />
                              For
                            </span>
                          </div>
                          <span className="text-[#6EACDA] font-bold text-lg">
                            {Number(proposal.votesFor)}
                          </span>
                        </div>
                        
                        <div className="relative">
                          <Progress value={progress} className="h-4 bg-[#03346E]/50" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-[#E2E2B6] drop-shadow-lg">
                              {totalVotesOnProposal > 0 ? `${progress.toFixed(1)}%` : "No votes"}
                            </span>
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-red-500"></div>
                            <span className="text-red-300 flex items-center gap-1 font-medium">
                              <XCircle className="w-4 h-4" />
                              Against
                            </span>
                          </div>
                          <span className="text-red-300 font-bold text-lg">
                            {Number(proposal.votesAgainst)}
                          </span>
                        </div>

                        {totalVotesOnProposal > 0 && (
                          <p className="text-center text-[#6EACDA]/60 text-xs">
                            Total votes cast: {totalVotesOnProposal}
                          </p>
                        )}
                      </div>

                      {/* Voting Buttons */}
                      {active && !proposal.executed && (
                        <>
                          {!isConnected ? (
                            <div className="p-4 rounded-lg bg-[#E2E2B6]/10 border border-[#E2E2B6]/30">
                              <p className="text-[#E2E2B6] text-sm text-center flex items-center justify-center gap-2">
                                <AlertCircle className="w-4 h-4" />
                                Connect your wallet to vote
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col sm:flex-row gap-3">
                              <Button
                                onClick={() => handleVote(proposal.id, true)}
                                disabled={isVotingOnThis || isVoting || isConfirmingVote}
                                className="flex-1 bg-[#6EACDA] hover:bg-[#8fc2e6] text-[#021526] font-semibold shadow-lg shadow-[#6EACDA]/30 py-6 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
                              >
                                {isVoting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Confirm in Wallet...
                                  </>
                                ) : isVotingOnThis || isConfirmingVote ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Voting...
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="mr-2 h-4 w-4" />
                                    Vote For
                                  </>
                                )}
                              </Button>
                              <Button
                                onClick={() => handleVote(proposal.id, false)}
                                disabled={isVotingOnThis || isVoting || isConfirmingVote}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg shadow-red-500/30 py-6 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
                              >
                                {isVoting ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Confirm in Wallet...
                                  </>
                                ) : isVotingOnThis || isConfirmingVote ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Voting...
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="mr-2 h-4 w-4" />
                                    Vote Against
                                  </>
                                )}
                              </Button>
                            </div>
                          )}
                        </>
                      )}

                      {/* Execute Button */}
                      {!active && !proposal.executed && (
                        <>
                          {Number(proposal.votesFor) > Number(proposal.votesAgainst) ? (
                            isConnected ? (
                              <Button
                                onClick={() => handleExecute(proposal.id)}
                                disabled={isExecutingThis || isExecuting || isConfirmingExecute}
                                className="w-full bg-[#E2E2B6] hover:bg-[#f4f4e0] text-[#021526] font-semibold shadow-lg shadow-[#E2E2B6]/30 py-6 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:scale-105"
                              >
                                {isExecuting ? (
                                  <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Confirm in Wallet...
                                  </>
                                ) : isExecutingThis || isConfirmingExecute ? (
                                  <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Executing...
                                  </>
                                ) : (
                                  <>
                                    <CheckCheck className="mr-2 h-5 w-5" />
                                    Execute Proposal
                                  </>
                                )}
                              </Button>
                            ) : (
                              <div className="p-4 rounded-lg bg-[#E2E2B6]/10 border border-[#E2E2B6]/30">
                                <p className="text-[#E2E2B6] text-sm text-center flex items-center justify-center gap-2">
                                  <AlertCircle className="w-4 h-4" />
                                  Connect your wallet to execute
                                </p>
                              </div>
                            )
                          ) : (
                            <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30">
                              <p className="text-red-300 text-sm text-center flex items-center justify-center gap-2">
                                <XCircle className="w-4 h-4" />
                                Proposal did not pass - cannot execute
                              </p>
                            </div>
                          )}
                        </>
                      )}

                      {/* Executed Badge */}
                      {proposal.executed && (
                        <div className="p-4 rounded-lg bg-[#E2E2B6]/10 border border-[#E2E2B6]/30">
                          <p className="text-[#E2E2B6] text-sm text-center flex items-center justify-center gap-2 font-semibold">
                            <CheckCheck className="w-5 h-5" />
                            This proposal has been successfully executed
                          </p>
                        </div>
                      )}

                      {/* Voting Ended */}
                      {!active && !proposal.executed && Number(proposal.votesFor) <= Number(proposal.votesAgainst) && (
                        <div className="p-4 rounded-lg bg-[#03346E]/30 border border-[#6EACDA]/20">
                          <p className="text-[#6EACDA]/70 text-sm text-center">
                            Voting period ended
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })
          )}
        </div>
      </div>
    </main>
  );
}
