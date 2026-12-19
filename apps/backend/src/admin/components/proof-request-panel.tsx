import { useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Badge, Button, Prompt, Text, Textarea, toast } from "@medusajs/ui"
import {
  errorMessage,
  proofsQueryKey,
  replyToProof,
  uploadProofFile,
  uploadProofVersion,
  type ProofRequest,
  type ProofRequestStatus,
} from "../lib/proofs"

type BadgeColor = "grey" | "green" | "blue" | "orange" | "purple"

const STATUS_LABEL: Record<ProofRequestStatus, string> = {
  awaiting_proof: "Awaiting proof",
  proof_ready: "Proof ready",
  changes_requested: "Changes requested",
  approved: "Approved",
  superseded: "Superseded",
}

const STATUS_COLOR: Record<ProofRequestStatus, BadgeColor> = {
  awaiting_proof: "orange",
  proof_ready: "blue",
  changes_requested: "orange",
  approved: "green",
  superseded: "grey",
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    currencyDisplay: "narrowSymbol",
  }).format(value)
}

type ProofRequestPanelProps = {
  request: ProofRequest
  orderId: string
  orderState?: string
}

export function ProofRequestPanel({
  request,
  orderId,
  orderState,
}: ProofRequestPanelProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [draft, setDraft] = useState("")

  const latest = request.proofs.find((p) => p.is_latest) ?? request.proofs[0]
  const older = request.proofs.filter((p) => p.id !== latest?.id)
  const hasProof = request.proofs.length > 0
  const isPaid = orderState === "paid"
  const isAwaitingPayment = orderState === "awaiting_payment"

  const upload = useMutation({
    mutationFn: async (selected: File) => {
      const key = await uploadProofFile(selected)
      return uploadProofVersion(request.id, key)
    },
    onSuccess: (proof) => {
      queryClient.invalidateQueries({ queryKey: proofsQueryKey(orderId) })
      queryClient.invalidateQueries({
        queryKey: ["orders", "detail", orderId],
      })
      toast.success(`Proof version ${proof.version} uploaded`)
      setFile(null)
      setConfirmOpen(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      setConfirmOpen(false)
    },
  })

  const reply = useMutation({
    mutationFn: (body: string) => replyToProof(request.id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: proofsQueryKey(orderId) })
      toast.success("Reply sent")
      setDraft("")
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const handleChooseFile = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
      fileInputRef.current.click()
    }
  }

  const handleUpload = () => {
    if (!file) {
      return
    }

    if (hasProof) {
      setConfirmOpen(true)
      return
    }

    upload.mutate(file)
  }

  const optionLabels = request.options
    ? Object.values(request.options).map((o) => o.label_en)
    : []

  return (
    <div className="flex flex-col gap-y-4 px-6 py-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-y-1">
          <Text size="small" weight="plus">
            {request.product_type}
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            {request.width_in} × {request.height_in} in · Qty{" "}
            {request.quantity} · {formatPrice(request.quoted_total)}
          </Text>
          {optionLabels.length > 0 && (
            <Text size="small" className="text-ui-fg-subtle">
              {optionLabels.join(" · ")}
            </Text>
          )}
          <a
            href={request.artwork_url}
            target="_blank"
            rel="noreferrer"
            className="w-fit"
          >
            <Text size="small" className="underline">
              Original artwork
              {request.artwork_filename ? ` (${request.artwork_filename})` : ""}
            </Text>
          </a>
        </div>

        <Badge size="2xsmall" color={STATUS_COLOR[request.status]}>
          {STATUS_LABEL[request.status]}
        </Badge>
      </div>

      {!latest && (
        <Text size="small" className="text-ui-fg-subtle">
          No proof uploaded yet.
        </Text>
      )}

      {latest && (
        <div className="flex flex-col gap-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Text size="small" weight="plus">
              Latest proof · Version {latest.version}
            </Text>
            <Badge size="2xsmall" color={STATUS_COLOR[latest.status]}>
              {STATUS_LABEL[latest.status]}
            </Badge>
          </div>
          {latest.approved_at && (
            <Text size="small" className="text-ui-fg-subtle">
              Approved {formatDate(latest.approved_at)}
            </Text>
          )}
          <a
            href={latest.url}
            target="_blank"
            rel="noreferrer"
            className="flex w-fit flex-col gap-y-1 rounded-md border border-ui-border-base bg-ui-bg-subtle p-3"
          >
            <img
              src={latest.url}
              alt={`Proof version ${latest.version}`}
              className="max-h-72 rounded-base object-contain"
            />
            <Text size="small" className="underline">
              Open proof
            </Text>
          </a>
        </div>
      )}

      {older.length > 0 && (
        <details>
          <summary className="cursor-pointer">
            <Text size="small" weight="plus" className="inline">
              Version history ({older.length})
            </Text>
          </summary>
          <div className="mt-2 flex flex-col gap-y-1">
            {older.map((proof) => (
              <a
                key={proof.id}
                href={proof.url}
                target="_blank"
                rel="noreferrer"
                className="w-fit"
              >
                <Text size="small" className="text-ui-fg-subtle underline">
                  Version {proof.version} · {STATUS_LABEL[proof.status]}
                  {proof.approved_at
                    ? ` · approved ${formatDate(proof.approved_at)}`
                    : ""}
                </Text>
              </a>
            ))}
          </div>
        </details>
      )}

      <div className="flex flex-col gap-y-2 border-t border-ui-border-base pt-3">
        <Text size="small" weight="plus">
          Upload proof
        </Text>
        {isPaid && (
          <Text size="small" className="text-ui-fg-subtle">
            This order is paid — proofs are read-only.
          </Text>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Button
            size="small"
            variant="secondary"
            disabled={isPaid || upload.isPending}
            onClick={handleChooseFile}
          >
            Choose file
          </Button>
          {file && (
            <Text size="small" className="text-ui-fg-subtle">
              {file.name}
            </Text>
          )}
          <Button
            size="small"
            disabled={isPaid || !file || upload.isPending}
            isLoading={upload.isPending}
            onClick={handleUpload}
          >
            {hasProof ? "Upload revision" : "Upload proof"}
          </Button>
        </div>
      </div>

      <Prompt
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        variant="confirmation"
      >
        <Prompt.Content>
          <Prompt.Header>
            <Prompt.Title>Upload revised proof?</Prompt.Title>
            <Prompt.Description>
              This supersedes version {latest?.version ?? request.proofs.length}{" "}
              and the customer will be notified.
              {isAwaitingPayment
                ? " The order will return to Awaiting Proof until the customer approves the new version."
                : ""}
            </Prompt.Description>
          </Prompt.Header>
          <Prompt.Footer>
            <Prompt.Cancel disabled={upload.isPending}>Cancel</Prompt.Cancel>
            <Prompt.Action
              disabled={upload.isPending || !file}
              onClick={() => file && upload.mutate(file)}
            >
              {upload.isPending ? "Uploading…" : "Upload revision"}
            </Prompt.Action>
          </Prompt.Footer>
        </Prompt.Content>
      </Prompt>

      <div className="flex flex-col gap-y-2 border-t border-ui-border-base pt-3">
        <Text size="small" weight="plus">
          Conversation
        </Text>
        {request.messages.length === 0 ? (
          <Text size="small" className="text-ui-fg-subtle">
            No messages yet.
          </Text>
        ) : (
          <div className="flex flex-col gap-y-2">
            {request.messages.map((message) => (
              <div
                key={message.id}
                className="flex flex-col gap-y-1 border-l-2 border-ui-border-base pl-3"
              >
                <div className="flex items-center gap-x-2">
                  <Text size="small" weight="plus">
                    {message.author_type === "staff" ? "Staff" : "Customer"}
                  </Text>
                  <Text size="small" className="text-ui-fg-subtle">
                    {formatDate(message.created_at)}
                  </Text>
                </div>
                <Text
                  size="small"
                  className="whitespace-pre-wrap [overflow-wrap:anywhere]"
                >
                  {message.body}
                </Text>
              </div>
            ))}
          </div>
        )}

        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Reply to the customer"
          aria-label="Reply to the customer"
          rows={3}
          maxLength={4000}
        />
        <div>
          <Button
            size="small"
            disabled={!draft.trim() || reply.isPending}
            isLoading={reply.isPending}
            onClick={() => reply.mutate(draft.trim())}
          >
            Send reply
          </Button>
        </div>
      </div>
    </div>
  )
}
