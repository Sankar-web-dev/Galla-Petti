import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, Edit3, Plus, RotateCcw, Trash2, X } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { AVAILABLE_PAYMENT_ICONS } from '@/constants/defaults';
import {
  useCreatePaymentMethod,
  useDeletePaymentMethod,
  usePaymentMethods,
  useToggleArchivePaymentMethod,
  useUpdatePaymentMethod,
} from '@/hooks/use-payment-methods';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useUIStore } from '@/stores/ui-store';
import type { PaymentMethod } from '@/types';
import {
  paymentMethodFormSchema,
  type PaymentMethodFormValues,
} from '@/validations';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function PaymentMethodsSettingsScreen() {
  const colors = useThemeColors();
  const showToast = useUIStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPm, setEditingPm] = useState<PaymentMethod | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PaymentMethod | null>(null);

  const { data: methods = [] } = usePaymentMethods({ includeArchived: true });
  const createMutation = useCreatePaymentMethod();
  const updateMutation = useUpdatePaymentMethod();
  const archiveMutation = useToggleArchivePaymentMethod();
  const deleteMutation = useDeletePaymentMethod();

  const activeList = methods.filter((m) => !m.isArchived);
  const archivedList = methods.filter((m) => m.isArchived);

  const form = useForm<PaymentMethodFormValues>({
    resolver: zodResolver(paymentMethodFormSchema) as never,
    defaultValues: { name: '', icon: 'Wallet' },
  });

  const openCreateModal = () => {
    setEditingPm(null);
    form.reset({ name: '', icon: 'Wallet' });
    setModalOpen(true);
  };

  const openEditModal = (pm: PaymentMethod) => {
    setEditingPm(pm);
    form.reset({ name: pm.name, icon: pm.icon });
    setModalOpen(true);
  };

  const handleSave = async (values: PaymentMethodFormValues) => {
    try {
      if (editingPm) {
        await updateMutation.mutateAsync({
          id: editingPm.id,
          input: values,
        });
        showToast('Payment method updated!', 'success');
      } else {
        await createMutation.mutateAsync(values);
        showToast('Payment method added!', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save payment method.',
        'error',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteMutation.mutateAsync(target.id);
      showToast('Payment method deleted.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cannot delete payment method.',
        'error',
      );
    }
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900">
      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Payment Labels ({activeList.length})
          </Text>
          <Pressable
            onPress={openCreateModal}
            className="flex-row items-center rounded-xl bg-green-600 px-3 py-2 active:opacity-85"
          >
            <Plus size={15} color="#FFFFFF" />
            <Text className="ml-1 text-xs font-bold text-white">Add Custom</Text>
          </Pressable>
        </View>

        <View className="gap-2">
          {activeList.map((pm) => (
            <View
              key={pm.id}
              className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-900">
                <DynamicIcon name={pm.icon} size={18} color={colors.primary} />
              </View>
              <Text className="ml-3 flex-1 text-sm font-semibold text-slate-900 dark:text-slate-50">
                {pm.name}
              </Text>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => openEditModal(pm)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700"
                >
                  <Edit3 size={15} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    archiveMutation.mutate({ id: pm.id, archived: true })
                  }
                  className="h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50"
                >
                  <Archive size={15} color="#F59E0B" />
                </Pressable>
                <Pressable
                  onPress={() => setDeleteTarget(pm)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50"
                >
                  <Trash2 size={15} color="#DC2626" />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        {archivedList.length > 0 ? (
          <View className="mt-6">
            <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Archived ({archivedList.length})
            </Text>
            <View className="gap-2">
              {archivedList.map((pm) => (
                <View
                  key={pm.id}
                  className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-100 px-3.5 py-3 opacity-80 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <DynamicIcon
                    name={pm.icon}
                    size={18}
                    color={colors.textSecondary}
                  />
                  <Text className="ml-3 flex-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {pm.name}
                  </Text>
                  <Pressable
                    onPress={() =>
                      archiveMutation.mutate({ id: pm.id, archived: false })
                    }
                    className="flex-row items-center rounded-xl bg-green-100 px-3 py-1.5 dark:bg-green-950"
                  >
                    <RotateCcw size={13} color={colors.primary} />
                    <Text className="ml-1 text-xs font-bold text-green-700 dark:text-green-400">
                      Restore
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <Text className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
          Payment methods act as transaction labels only. Galla Petti does not sync
          with external bank accounts or cards.
        </Text>
      </ScrollView>

      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setModalOpen(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-white p-5 pb-8 dark:bg-slate-800">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {editingPm ? 'Edit Payment Method' : 'New Payment Method'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)}>
                <X size={20} color="#64748B" />
              </Pressable>
            </View>

            <Text className="mb-1.5 text-xs font-semibold uppercase text-slate-500">
              Name
            </Text>
            <Controller
              control={form.control}
              name="name"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  value={value}
                  onChangeText={onChange}
                  placeholder="e.g., RuPay UPI, Meal Card"
                  placeholderTextColor={colors.textSecondary}
                  maxLength={32}
                  className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                />
              )}
            />
            {form.formState.errors.name ? (
              <Text className="mb-3 text-xs text-red-600">
                {form.formState.errors.name.message}
              </Text>
            ) : null}

            <Text className="mb-2 text-xs font-semibold uppercase text-slate-500">
              Icon
            </Text>
            <Controller
              control={form.control}
              name="icon"
              render={({ field: { value, onChange } }) => (
                <View className="mb-5 flex-row flex-wrap gap-2">
                  {AVAILABLE_PAYMENT_ICONS.map((iconName) => {
                    const active = value === iconName;
                    return (
                      <Pressable
                        key={iconName}
                        onPress={() => onChange(iconName)}
                        className={`h-11 w-11 items-center justify-center rounded-xl border ${
                          active
                            ? 'border-green-600 bg-green-50 dark:bg-green-950'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
                        }`}
                      >
                        <DynamicIcon
                          name={iconName}
                          size={20}
                          color={active ? colors.primary : colors.textSecondary}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />

            <Pressable
              onPress={() => void form.handleSubmit(handleSave)()}
              className="items-center rounded-2xl bg-green-600 py-3.5"
            >
              <Text className="text-base font-bold text-white">
                {editingPm ? 'Update' : 'Add Payment Method'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Payment Method?"
        message={`Delete "${deleteTarget?.name}"? Payment methods linked to transactions cannot be deleted permanently and should be archived instead.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}
