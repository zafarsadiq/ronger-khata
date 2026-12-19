import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Spinner } from "@medusajs/icons"
import { Button, Container, Input, Label, Text, toast } from "@medusajs/ui"
import {
  DISTRICTS_QUERY_KEY,
  createDistrict,
  deleteDistrict,
  errorMessage,
  listDistricts,
  updateDistrict,
  type District,
} from "../../lib/districts"

export const config = defineRouteConfig({ label: "Delivery Charges" })

function parseCharge(value: string): {
  charge: number | null
  error?: string
} {
  if (!value.trim()) {
    return { charge: null }
  }

  const charge = Number(value)
  if (!Number.isFinite(charge) || charge < 0) {
    return { charge: null, error: "Enter a charge of 0 or more." }
  }

  return { charge }
}

type DistrictRowProps = {
  district: District
}

function DistrictRow({ district }: DistrictRowProps) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState(
    district.charge != null ? String(district.charge) : ""
  )
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [rowError, setRowError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: (charge: number | null) =>
      updateDistrict(district.id, { charge }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DISTRICTS_QUERY_KEY })
      toast.success(`${district.name} delivery charge saved`)
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const remove = useMutation({
    mutationFn: () => deleteDistrict(district.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DISTRICTS_QUERY_KEY })
      toast.success(`${district.name} removed`)
    },
    onError: (e) => {
      toast.error(errorMessage(e))
      setConfirmRemove(false)
    },
  })

  const handleSave = () => {
    setRowError(null)
    const { charge, error } = parseCharge(value)
    if (error) {
      setRowError(error)
      return
    }
    save.mutate(charge)
  }

  const pending = save.isPending || remove.isPending

  return (
    <div className="flex flex-col gap-y-1 border-b border-ui-border-base px-6 py-3 last:border-b-0">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col">
          <Text size="small" weight="plus">
            {district.name}
          </Text>
          <Text size="small" className="text-ui-fg-subtle">
            {district.charge != null
              ? `Charge: ৳${district.charge}`
              : "Not set"}
          </Text>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex w-36">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Charge (BDT)"
              aria-label={`${district.name} delivery charge`}
            />
          </div>

          {confirmRemove ? (
            <>
              <Button
                size="small"
                variant="primary"
                isLoading={remove.isPending}
                disabled={pending}
                onClick={() => remove.mutate()}
              >
                Confirm remove
              </Button>
              <Button
                size="small"
                variant="secondary"
                disabled={pending}
                onClick={() => setConfirmRemove(false)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                size="small"
                isLoading={save.isPending}
                disabled={pending}
                onClick={handleSave}
              >
                Save
              </Button>
              <Button
                size="small"
                variant="secondary"
                disabled={pending}
                onClick={() => setConfirmRemove(true)}
              >
                Remove
              </Button>
            </>
          )}
        </div>
      </div>

      {rowError && (
        <Text size="small" className="text-ui-fg-error">
          {rowError}
        </Text>
      )}
    </div>
  )
}

function AddDistrictForm() {
  const queryClient = useQueryClient()
  const [name, setName] = useState("")
  const [charge, setCharge] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const create = useMutation({
    mutationFn: (body: { name: string; charge: number | null }) =>
      createDistrict(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: DISTRICTS_QUERY_KEY })
      toast.success("District added")
      setName("")
      setCharge("")
    },
    onError: (e) => toast.error(errorMessage(e)),
  })

  const handleAdd = () => {
    setFormError(null)

    if (!name.trim()) {
      setFormError("Enter a district name.")
      return
    }

    const parsed = parseCharge(charge)
    if (parsed.error) {
      setFormError(parsed.error)
      return
    }

    create.mutate({ name: name.trim(), charge: parsed.charge })
  }

  return (
    <Container className="flex flex-col gap-y-4 px-6 py-4">
      <div className="flex flex-col gap-y-1">
        <Text size="small" weight="plus">
          Add district
        </Text>
        <Text size="small" className="text-ui-fg-subtle">
          Delivery charge is in BDT. Leave blank until you know the charge.
        </Text>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-56 flex-col gap-y-1">
          <Label htmlFor="new-district-name">District name</Label>
          <Input
            id="new-district-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Dhaka"
          />
        </div>
        <div className="flex w-40 flex-col gap-y-1">
          <Label htmlFor="new-district-charge">Delivery charge</Label>
          <Input
            id="new-district-charge"
            type="number"
            step="0.01"
            min="0"
            value={charge}
            onChange={(e) => setCharge(e.target.value)}
            placeholder="e.g. 60"
          />
        </div>
        <Button
          size="small"
          onClick={handleAdd}
          isLoading={create.isPending}
          disabled={create.isPending}
        >
          Add district
        </Button>
      </div>

      {formError && (
        <Text size="small" className="text-ui-fg-error">
          {formError}
        </Text>
      )}
    </Container>
  )
}

const DeliveryChargesPage = () => {
  const { data: districts, isLoading } = useQuery({
    queryKey: DISTRICTS_QUERY_KEY,
    queryFn: listDistricts,
  })

  return (
    <div className="flex flex-col gap-y-4 p-6">
      <div className="flex flex-col gap-y-1">
        <Text size="large" weight="plus">
          Delivery Charges
        </Text>
        <Text size="small" className="text-ui-fg-subtle">
          Set the delivery charge for each Bangladesh district. Checkout uses the
          district selected in the delivery address.
        </Text>
      </div>

      <AddDistrictForm />

      {isLoading ? (
        <Container className="flex items-center justify-center p-8">
          <Spinner />
        </Container>
      ) : (
        <Container className="divide-y divide-ui-border-base p-0">
          {!districts?.length ? (
            <div className="px-6 py-4">
              <Text size="small" className="text-ui-fg-subtle">
                No districts yet. Add one above.
              </Text>
            </div>
          ) : (
            districts.map((district) => (
              <DistrictRow key={district.id} district={district} />
            ))
          )}
        </Container>
      )}
    </div>
  )
}

export default DeliveryChargesPage
