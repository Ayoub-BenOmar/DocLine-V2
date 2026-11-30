package org.ayoub.docline.repository;

import org.ayoub.docline.model.entity.Doctor;
import org.ayoub.docline.model.enums.UserStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Integer> {
    Optional<Doctor> findByMedicalLicence(String medicalLicence);
    boolean existsByMedicalLicence(String medicalLicence);
    Optional<Doctor> findByEmail(String email);

    // Hold the doctor's schedule lock through the availability check and write.
    @Query(value = "SELECT user_id FROM doctors WHERE user_id = :id FOR UPDATE", nativeQuery = true)
    Optional<Integer> lockSchedule(@Param("id") Integer id);

    List<Doctor> findByStatus(UserStatus status);

    @Query("SELECT d FROM Doctor d WHERE d.speciality.id = :specialityId AND d.status = org.ayoub.docline.model.enums.UserStatus.ACTIVE AND d.isActivated = true")
    List<Doctor> findBySpecialityId(@Param("specialityId") Integer specialityId);

    @Query("SELECT d FROM Doctor d WHERE d.city.id = :cityId AND d.status = org.ayoub.docline.model.enums.UserStatus.ACTIVE AND d.isActivated = true")
    List<Doctor> findByCityId(@Param("cityId") Integer cityId);

    @Query("SELECT d FROM Doctor d WHERE d.status = org.ayoub.docline.model.enums.UserStatus.ACTIVE AND d.isActivated = true")
    List<Doctor> findActiveDoctors();

    String PUBLIC_DOCTORS = "SELECT d FROM Doctor d WHERE d.status = org.ayoub.docline.model.enums.UserStatus.ACTIVE " +
            "AND d.isActivated = true AND (d.isSuspended = false OR d.isSuspended IS NULL) ";

    @Query(PUBLIC_DOCTORS + "AND d.id = :id")
    Optional<Doctor> findPublicById(@Param("id") Integer id);

    @Query(PUBLIC_DOCTORS + "AND (:cityId IS NULL OR d.city.id = :cityId) AND (:specialityId IS NULL OR d.speciality.id = :specialityId) ORDER BY d.lastName, d.name, d.id")
    Page<Doctor> findAllByFilters(@Param("cityId") Integer cityId, @Param("specialityId") Integer specialityId, Pageable pageable);
}
