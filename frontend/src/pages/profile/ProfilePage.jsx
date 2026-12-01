import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { profileSchema } from '../../utils/validation';
import { ACADEMIC_YEARS, SCHOLARSHIP_TEMPLATES } from '../../utils/constants';
import { Card, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export function ProfilePage() {
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      mobile: user?.mobile || '',
      college: user?.college || '',
      university: user?.university || '',
      course: user?.course || '',
      academicYear: user?.scholarshipAcademicYear || ACADEMIC_YEARS[0],
      preferredScholarship: user?.preferredScholarship || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        fullName: user.fullName || '',
        email: user.email || '',
        mobile: user.mobile || '',
        college: user.college || '',
        university: user.university || '',
        course: user.course || '',
        academicYear: user.scholarshipAcademicYear || ACADEMIC_YEARS[0],
        preferredScholarship: user.preferredScholarship || '',
      });
    }
  }, [user, reset]);

  const onSubmit = async (values) => {
    try {
      await updateProfile({
        fullName: values.fullName,
        email: values.email,
        mobile: values.mobile,
        college: values.college,
        university: values.university,
        course: values.course,
        scholarshipAcademicYear: values.academicYear,
        preferredScholarship: values.preferredScholarship,
      });
      toast.success('Profile updated.');
      setIsEditing(false);
    } catch (err) {
      toast.error(err.message || 'Unable to update profile.');
    }
  };

  const handleCancel = () => {
    reset();
    setIsEditing(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">Student Profile</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Keep your personal, academic, and scholarship preferences accurate.
          </p>
        </div>
        {!isEditing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
            leftIcon={<Pencil className="h-4 w-4" />}
          >
            Edit Profile
          </Button>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card>
          <CardHeader title="Personal Details" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              required
              disabled={!isEditing}
              error={errors.fullName?.message}
              {...register('fullName')}
            />
            <Input
              label="Email Address"
              type="email"
              required
              disabled={!isEditing}
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Mobile Number"
              required
              maxLength={10}
              disabled={!isEditing}
              error={errors.mobile?.message}
              {...register('mobile')}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Academic Details" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="College / Institute"
              required
              disabled={!isEditing}
              error={errors.college?.message}
              {...register('college')}
            />
            <Input
              label="University"
              required
              disabled={!isEditing}
              error={errors.university?.message}
              {...register('university')}
            />
            <Input
              label="Course"
              required
              disabled={!isEditing}
              error={errors.course?.message}
              {...register('course')}
            />
            <Select
              label="Target Academic Year"
              required
              disabled={!isEditing}
              options={ACADEMIC_YEARS.map((y) => ({ value: y, label: y }))}
              error={errors.academicYear?.message}
              {...register('academicYear')}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Application Preferences" />
          <Select
            label="Preferred Scholarship / Scheme"
            disabled={!isEditing}
            placeholder="Select preferred scholarship"
            options={SCHOLARSHIP_TEMPLATES.map((t) => ({ value: t.name, label: t.name }))}
            {...register('preferredScholarship')}
          />
        </Card>

        {isEditing && (
          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save Changes
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}

