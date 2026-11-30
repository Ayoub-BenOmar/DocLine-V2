package org.ayoub.docline.controller.admin;

import lombok.RequiredArgsConstructor;
import org.ayoub.docline.model.dto.DoctorListingDto;
import org.ayoub.docline.model.dto.PatientProfileDto;
import org.ayoub.docline.model.dto.CityDto;
import org.ayoub.docline.model.dto.SpecialtyDto;
import org.ayoub.docline.model.dto.CityStatisticDto;
import org.ayoub.docline.model.dto.SpecialtyStatisticDto;

import org.ayoub.docline.service.AdminService;
import org.ayoub.docline.service.AdminAnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final AdminAnalyticsService analyticsService;

    @GetMapping("/statistics/appointments")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<AdminAnalyticsService.Overview> getAppointmentStatistics(
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(required = false) Integer cityId) {
        return ResponseEntity.ok(analyticsService.overview(days, cityId));
    }

    @GetMapping("/patients")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<PatientProfileDto>> getAllPatients() {
        return ResponseEntity.ok(adminService.getAllPatients());
    }

    @PutMapping("/patients/{patientId}/suspend")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> suspendPatient(@PathVariable Integer patientId) {
        adminService.suspendPatient(patientId);
        return ResponseEntity.ok("Patient suspension status toggled successfully");
    }

    @GetMapping("/doctors")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<DoctorListingDto>> getAllDoctors() {
        return ResponseEntity.ok(adminService.getAllDoctors());
    }

    @GetMapping("/doctors/pending")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<DoctorListingDto>> getPendingDoctors() {
        return ResponseEntity.ok(adminService.getPendingDoctors());
    }

    @PutMapping("/doctors/{doctorId}/approve")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> approveDoctor(@PathVariable Integer doctorId) {
        adminService.approveDoctor(doctorId);
        return ResponseEntity.ok("Doctor approved successfully");
    }

    @PutMapping("/doctors/{doctorId}/reject")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> rejectDoctor(@PathVariable Integer doctorId) {
        adminService.rejectDoctor(doctorId);
        return ResponseEntity.ok("Doctor rejected successfully");
    }

    @PutMapping("/doctors/{doctorId}/suspend")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> suspendDoctor(@PathVariable Integer doctorId) {
        adminService.suspendDoctor(doctorId);
        return ResponseEntity.ok("Doctor suspension status toggled successfully");
    }

    @PostMapping("/cities")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<CityDto> addCity(@RequestBody CityDto cityDto) {
        return ResponseEntity.ok(adminService.addCity(cityDto));
    }

    @GetMapping("/cities")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<CityDto>> getAllCities() {
        return ResponseEntity.ok(adminService.getAllCities());
    }

    @PutMapping("/cities/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> updateCity(@PathVariable Integer id, @RequestBody CityDto cityDto) {
        adminService.updateCity(id, cityDto);
        return ResponseEntity.ok("City updated successfully");
    }

    @DeleteMapping("/cities/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> deleteCity(@PathVariable Integer id) {
        adminService.deleteCity(id);
        return ResponseEntity.ok("City deleted successfully");
    }

    @PostMapping("/specialities")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<SpecialtyDto> addSpecialty(@RequestBody SpecialtyDto specialtyDto) {
        return ResponseEntity.ok(adminService.addSpecialty(specialtyDto));
    }

    @GetMapping("/specialities")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<SpecialtyDto>> getAllSpecialties() {
        return ResponseEntity.ok(adminService.getAllSpecialties());
    }

    @PutMapping("/specialities/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> updateSpecialty(@PathVariable Integer id, @RequestBody SpecialtyDto specialtyDto) {
        adminService.updateSpecialty(id, specialtyDto);
        return ResponseEntity.ok("Specialty updated successfully");
    }

    @DeleteMapping("/specialities/{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> deleteSpecialty(@PathVariable Integer id) {
        adminService.deleteSpecialty(id);
        return ResponseEntity.ok("Specialty deleted successfully");
    }

    @GetMapping("/cities/statistics")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<CityStatisticDto>> getCityStatistics() {
        return ResponseEntity.ok(adminService.getCityStatistics());
    }

    @GetMapping("/specialities/statistics")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<SpecialtyStatisticDto>> getSpecialtyStatistics() {
        return ResponseEntity.ok(adminService.getSpecialtyStatistics());
    }

}
