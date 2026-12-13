import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Archive, Check, Edit3, Plus, RotateCcw, Trash2, X } from 'lucide-react-native';
import { Controller, useForm } from 'react-hook-form';
import { CATEGORY_COLOR_PALETTE } from '@/constants/colors';
import { AVAILABLE_CATEGORY_ICONS } from '@/constants/defaults';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useToggleArchiveCategory,
  useUpdateCategory,
} from '@/hooks/use-categories';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { useUIStore } from '@/stores/ui-store';
import type { Category, TransactionType } from '@/types';
import { categoryFormSchema, type CategoryFormValues } from '@/validations';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function CategoriesSettingsScreen() {
  const colors = useThemeColors();
  const showToast = useUIStore((s) => s.showToast);

  const [tab, setTab] = useState<TransactionType>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const { data: categories = [] } = useCategories({ includeArchived: true });
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const archiveMutation = useToggleArchiveCategory();
  const deleteMutation = useDeleteCategory();

  const filtered = useMemo(
    () => categories.filter((c) => c.type === tab),
    [categories, tab],
  );
  const activeList = filtered.filter((c) => !c.isArchived);
  const archivedList = filtered.filter((c) => c.isArchived);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema) as never,
    defaultValues: {
      name: '',
      type: tab,
      icon: 'Utensils',
      color: CATEGORY_COLOR_PALETTE[0],
    },
  });

  const openCreateModal = () => {
    setEditingCat(null);
    form.reset({
      name: '',
      type: tab,
      icon: tab === 'income' ? 'Briefcase' : 'Utensils',
      color: CATEGORY_COLOR_PALETTE[0],
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCat(cat);
    form.reset({
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
      color: cat.color,
    });
    setModalOpen(true);
  };

  const handleSave = async (values: CategoryFormValues) => {
    try {
      if (editingCat) {
        await updateMutation.mutateAsync({
          id: editingCat.id,
          input: {
            name: values.name,
            icon: values.icon,
            color: values.color,
          },
        });
        showToast('Category updated!', 'success');
      } else {
        await createMutation.mutateAsync({
          name: values.name,
          type: tab,
          icon: values.icon,
          color: values.color,
        });
        showToast('Category created!', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save category.',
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
      showToast('Category deleted.', 'info');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Cannot delete category.',
        'error',
      );
    }
  };

  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-900">
      <View className="px-4 pt-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 flex-row rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
            {(['expense', 'income'] as const).map((t) => {
              const active = tab === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setTab(t)}
                  className={`flex-1 items-center rounded-xl py-2 ${
                    active ? 'bg-white shadow-sm dark:bg-slate-700' : ''
                  }`}
                >
                  <Text
                    className={`text-xs font-bold capitalize ${
                      active
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={openCreateModal}
            className="flex-row items-center rounded-2xl bg-green-600 px-3.5 py-2.5 active:opacity-85"
          >
            <Plus size={16} color="#FFFFFF" />
            <Text className="ml-1 text-xs font-bold text-white">Add</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Active Categories ({activeList.length})
        </Text>
        <View className="gap-2">
          {activeList.map((cat) => (
            <View
              key={cat.id}
              className="flex-row items-center rounded-2xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800"
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${cat.color}20` }}
              >
                <DynamicIcon name={cat.icon} size={18} color={cat.color} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {cat.name}
                </Text>
                <Text className="text-[11px] text-slate-400">
                  {cat.isDefault ? 'Default' : 'Custom'}
                </Text>
              </View>

              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => openEditModal(cat)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700"
                >
                  <Edit3 size={15} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    archiveMutation.mutate({ id: cat.id, archived: true })
                  }
                  className="h-9 w-9 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-950/50"
                >
                  <Archive size={15} color="#F59E0B" />
                </Pressable>
                {!cat.isDefault ? (
                  <Pressable
                    onPress={() => setDeleteTarget(cat)}
                    className="h-9 w-9 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50"
                  >
                    <Trash2 size={15} color="#DC2626" />
                  </Pressable>
                ) : null}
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
              {archivedList.map((cat) => (
                <View
                  key={cat.id}
                  className="flex-row items-center rounded-2xl border border-slate-200 bg-slate-100 px-3.5 py-3 opacity-80 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <View
                    className="h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${cat.color}20` }}
                  >
                    <DynamicIcon name={cat.icon} size={18} color={cat.color} />
                  </View>
                  <Text className="ml-3 flex-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {cat.name}
                  </Text>
                  <Pressable
                    onPress={() =>
                      archiveMutation.mutate({ id: cat.id, archived: false })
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
      </ScrollView>

      {/* Create / Edit Modal */}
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
                {editingCat ? 'Edit Category' : `New ${tab} Category`}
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
                  placeholder="Category name"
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
              Colour
            </Text>
            <Controller
              control={form.control}
              name="color"
              render={({ field: { value, onChange } }) => (
                <View className="mb-4 flex-row flex-wrap gap-2.5">
                  {CATEGORY_COLOR_PALETTE.map((hex) => (
                    <Pressable
                      key={hex}
                      onPress={() => onChange(hex)}
                      style={{ backgroundColor: hex }}
                      className="h-8 w-8 items-center justify-center rounded-full"
                    >
                      {value === hex ? (
                        <Check size={14} color="#FFFFFF" />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              )}
            />

            <Text className="mb-2 text-xs font-semibold uppercase text-slate-500">
              Icon
            </Text>
            <Controller
              control={form.control}
              name="icon"
              render={({ field: { value, onChange } }) => (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="mb-5"
                >
                  <View className="flex-row gap-2">
                    {AVAILABLE_CATEGORY_ICONS.map((iconName) => {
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
                </ScrollView>
              )}
            />

            <Pressable
              onPress={() => void form.handleSubmit(handleSave)()}
              className="items-center rounded-2xl bg-green-600 py-3.5"
            >
              <Text className="text-base font-bold text-white">
                {editingCat ? 'Update Category' : 'Create Category'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Delete "${deleteTarget?.name}"? Categories with existing transactions cannot be deleted permanently and should be archived instead.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}
