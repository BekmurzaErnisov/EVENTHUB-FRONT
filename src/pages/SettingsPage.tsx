import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { authService } from '../services/auth.service';
import { getImageUrl } from '../utils/getImageUrl';
import formStyles from './LoginPage.module.css';
import styles from './SettingsPage.module.css';

export const SettingsPage: React.FC = () => {
  const { user, updateUser, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileError, setProfileError] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAvatarRemoved, setIsAvatarRemoved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const displayName = name || email || 'Профиль';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsAvatarRemoved(false);
    setAvatarUrl(URL.createObjectURL(file));
  };

  const handleRemoveAvatar = () => {
    setSelectedFile(null);
    setIsAvatarRemoved(true);
    setAvatarUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    try {
      setLoadingProfile(true);

      if (selectedFile) {
        await authService.uploadAvatar(selectedFile);
      } else if (isAvatarRemoved) {
        await authService.deleteAvatar();
      }

      const updatedUser = await authService.updateProfile({ name, email });

      // Обновляем пользователя в контексте — шапка сайта сразу покажет новое имя и аватар.
      // Раньше для этого вызывался login() с токеном, прочитанным из localStorage вручную.
      updateUser({
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatarUrl: updatedUser.avatarUrl,
      });
      setAvatarUrl(updatedUser.avatarUrl || '');

      setSelectedFile(null);
      setIsAvatarRemoved(false);
      setProfileSuccess('Данные профиля успешно обновлены');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Ошибка обновления профиля');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Заполните все поля пароля');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Длина нового пароля должна быть от 6 символов');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Пароли не совпадают');
      return;
    }

    try {
      await authService.changePassword({
        oldPassword: currentPassword,
        newPassword: newPassword,
      });

      setPasswordSuccess('Пароль успешно обновлен');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(''), 3000);
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Не удалось изменить пароль');
    }
  };

  const avatarSrc = getImageUrl(avatarUrl);

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Вы уверены, что хотите удалить аккаунт? Это действие необратимо и все ваши мероприятия будут удалены.'
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);
      setDeleteError('');
      await deleteAccount();
      navigate('/', { replace: true });
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Ошибка при удалении аккаунта');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={formStyles.page}>
      <div className={`${formStyles.card} ${styles.card}`}>
        <h2 className={formStyles.title}>Настройки аккаунта</h2>
        <p className={formStyles.description}>Управление личным профилем и безопасностью</p>

        <form onSubmit={handleProfileSubmit} className={styles.profileForm}>
          <div className={styles.avatarBlock}>
            <div className={styles.avatar}>
              {avatarSrc ? (
                <img src={avatarSrc} alt="Аватар" className={styles.avatarImage} />
              ) : (
                avatarLetter
              )}
            </div>

            <input
              type="file"
              accept="image/png, image/jpeg, image/webp"
              ref={fileInputRef}
              onChange={handleAvatarChange}
              className={styles.hiddenInput}
            />

            <div className={styles.avatarActions}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={styles.smallButton}
              >
                Загрузить фото
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className={styles.smallDangerButton}
                >
                  Удалить
                </button>
              )}
            </div>
          </div>

          <h3 className={styles.sectionTitle}>Личные данные</h3>

          <div className={formStyles.fieldGroup}>
            <label className={formStyles.label}>Имя пользователя</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Введите ваше имя"
              className={formStyles.input}
            />
          </div>

          <div className={formStyles.fieldGroup}>
            <label className={formStyles.label}>Электронная почта</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className={formStyles.input}
            />
          </div>

          {profileError && <p className={`${formStyles.error} ${styles.message}`}>{profileError}</p>}
          {profileSuccess && <p className={styles.success}>{profileSuccess}</p>}

          <button type="submit" className={formStyles.submitButton} disabled={loadingProfile}>
            {loadingProfile ? 'Сохранение...' : 'Сохранить данные профиля'}
          </button>
        </form>

        <hr className={styles.divider} />

        <form onSubmit={handlePasswordSubmit}>
          <h3 className={styles.sectionTitle}>Безопасность и пароль</h3>

          <div className={formStyles.fieldGroup}>
            <label className={formStyles.label}>Текущий пароль</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className={formStyles.input}
            />
          </div>

          <div className={formStyles.fieldGroup}>
            <label className={formStyles.label}>Новый пароль</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              className={formStyles.input}
            />
          </div>

          <div className={formStyles.fieldGroup}>
            <label className={formStyles.label}>Подтвердите новый пароль</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Повторите новый пароль"
              className={formStyles.input}
            />
          </div>

          {passwordError && <p className={formStyles.error}>{passwordError}</p>}
          {passwordSuccess && <p className={styles.success}>{passwordSuccess}</p>}

          <button type="submit" className={`${formStyles.submitButton} ${styles.passwordButton}`}>
            Изменить пароль
          </button>
        </form>

        <hr className={styles.divider} />

        <div className={styles.dangerZone}>
          <h3 className={styles.dangerTitle}>Удаление аккаунта</h3>
          <p className={styles.dangerText}>
            После удаления аккаунта восстановить данные будет невозможно. Все ваши созданные мероприятия и настройки будут окончательно удалены.
          </p>

          {deleteError && <p className={`${formStyles.error} ${styles.message}`}>{deleteError}</p>}

          <button
            type="button"
            onClick={handleDeleteAccount}
            disabled={isDeleting}
            className={styles.deleteButton}
          >
            {isDeleting ? 'Удаление...' : 'Удалить аккаунт'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
